-- Run on the portal. All fixtures and credential changes are rolled back.
begin;
do $test$
declare
  rid uuid=gen_random_uuid(); uid uuid; school uuid; payload jsonb; response jsonb;
  cancel_rid uuid=gen_random_uuid(); slot uuid=gen_random_uuid();
  n integer; event_time timestamptz=clock_timestamp()-interval '10 minutes';
begin
  select id into uid from auth.users order by created_at limit 1;
  select id into school from public.edu_schools where active order by id limit 1;
  if uid is null or school is null then raise exception 'Test requires existing owner and school'; end if;
  insert into diary_sync.status_config(singleton,secret_hash,enabled)
    values(true,encode(extensions.digest(repeat('a',64),'sha256'),'hex'),true)
    on conflict(singleton) do update set secret_hash=excluded.secret_hash,enabled=true;
  insert into public.edu_requests(id,user_id,school_id,service,request_key,school_year,
    student_name,birth_date,guardian_name,phone,address,stage,grade,status,created_at,updated_at)
    values(rid,uid,school,'matricula',gen_random_uuid(),2027,'TESTE TÉCNICO — NÃO É ALUNO',
      '2000-01-01','Responsável de teste','00000000000','Teste técnico sem endereço real',
      'fundamental','1º ano','recebido',event_time-interval '1 hour',event_time-interval '1 hour');
  payload=jsonb_build_object('source_project','fuinhvqwmwmjxxjvmhfs','event_id',gen_random_uuid(),
    'revision',1,'request_id',rid,'protocol',(select protocol from public.edu_requests where id=rid),
    'school_id',school,'status','em_analise','note','Conferência técnica.',
    'event_at',event_time,'enrollment_confirmed',false);

  execute 'set local role service_role';
  response=public.edu_receive_diary_status(payload,repeat('a',64));
  if response->>'outcome'<>'applied' then raise exception 'Analysis not applied: %',response; end if;
  if (select status from public.edu_requests where id=rid)<>'em_analise' then raise exception 'Wrong portal state'; end if;
  response=public.edu_receive_diary_status(payload,repeat('a',64));
  if response->>'outcome'<>'duplicate' then raise exception 'Duplicate not detected'; end if;
  if (select count(*) from public.edu_request_events where request_id=rid)<>1 then raise exception 'History duplicated'; end if;
  execute 'reset role';
  if (select o.payload->>'source_status' from diary_sync.outbox o where request_id=rid)<>'recebido'
    then raise exception 'Received status echoed to the outbound queue'; end if;

  execute 'set local role service_role';
  response=public.edu_receive_diary_status(payload||jsonb_build_object('event_id',gen_random_uuid(),'revision',2,
    'status','pendencia','event_at',event_time+interval '1 minute'),repeat('a',64));
  if response->>'portal_status'<>'documentos_pendentes' then raise exception 'Pending state not mapped'; end if;
  response=public.edu_receive_diary_status(payload||jsonb_build_object('event_id',gen_random_uuid(),'revision',1),repeat('a',64));
  if response->>'outcome'<>'stale' then raise exception 'Old revision not ignored'; end if;
  begin
    perform public.edu_receive_diary_status(payload||jsonb_build_object('school_id',gen_random_uuid()),repeat('a',64));
    raise exception 'Wrong school accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.edu_receive_diary_status(payload||jsonb_build_object('protocol','OTHER'),repeat('a',64));
    raise exception 'Wrong protocol accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.edu_receive_diary_status(payload,repeat('b',64));
    raise exception 'Wrong credential accepted';
  exception when invalid_authorization_specification then null; end;
  begin
    perform public.edu_receive_diary_status(payload||jsonb_build_object('status','matriculada'),repeat('a',64));
    raise exception 'Unconfirmed enrollment accepted';
  exception when invalid_parameter_value then null; end;
  response=public.edu_receive_diary_status(payload||jsonb_build_object('event_id',gen_random_uuid(),'revision',3,
    'status','matriculada','enrollment_confirmed',true,'event_at',event_time+interval '2 minutes'),repeat('a',64));
  if response->>'portal_status'<>'confirmado' then raise exception 'Confirmation not mapped'; end if;
  response=public.edu_receive_diary_status(payload||jsonb_build_object('event_id',gen_random_uuid(),'revision',4,
    'status','cancelada','event_at',event_time+interval '3 minutes'),repeat('a',64));
  if response->>'outcome'<>'conflict' or (select status from public.edu_requests where id=rid)<>'confirmado'
    then raise exception 'Terminal confirmation overwritten'; end if;
  execute 'reset role';

  insert into public.edu_slots(id,school_id,starts_at,ends_at,capacity,booked)
    values(slot,school,now()+interval '1 day',now()+interval '1 day 1 hour',1,1);
  insert into public.edu_requests(id,user_id,school_id,service,request_key,school_year,
    student_name,birth_date,guardian_name,phone,address,stage,grade,status,slot_id,created_at,updated_at)
    values(cancel_rid,uid,school,'matricula',gen_random_uuid(),2027,'TESTE TÉCNICO DE CANCELAMENTO',
      '2000-01-01','Responsável de teste','00000000000','Teste técnico sem endereço real',
      'fundamental','1º ano','agendado',slot,event_time-interval '1 hour',event_time-interval '1 hour');
  payload=payload||jsonb_build_object('event_id',gen_random_uuid(),'revision',5,'request_id',cancel_rid,
    'protocol',(select protocol from public.edu_requests where id=cancel_rid),'status','cancelada');
  execute 'set local role service_role';
  response=public.edu_receive_diary_status(payload,repeat('a',64));
  if response->>'portal_status'<>'cancelado'
    or (select slot_id from public.edu_requests where id=cancel_rid) is not null
    or (select booked from public.edu_slots where id=slot)<>0
    then raise exception 'Cancellation did not release the booked appointment'; end if;
  perform public.edu_receive_diary_status(payload,repeat('a',64));
  if (select booked from public.edu_slots where id=slot)<>0
    then raise exception 'Duplicate cancellation changed the appointment twice'; end if;
  execute 'reset role';

  perform set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated')::text,true);
  execute 'set local role authenticated';
  select count(*) into n from public.edu_requests where id=rid;
  if n<>1 then raise exception 'Owner cannot read own protocol'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims',jsonb_build_object('sub',gen_random_uuid(),'role','authenticated')::text,true);
  execute 'set local role authenticated';
  select count(*) into n from public.edu_requests where id=rid;
  if n<>0 then raise exception 'Other user can read protocol'; end if;
  select count(*) into n from public.edu_request_events where request_id=rid;
  if n<>0 then raise exception 'Other user can read history'; end if;
  begin
    perform public.edu_receive_diary_status(payload,repeat('a',64));
    raise exception 'Authenticated user can execute the receiver';
  exception when insufficient_privilege then null; end;
  execute 'reset role';
  execute 'set local role anon';
  begin
    perform public.edu_receive_diary_status(payload,repeat('a',64));
    raise exception 'Anonymous user can execute the receiver';
  exception when insufficient_privilege then null; end;
  execute 'reset role';
end $test$;
rollback;
select 'passed' as transactional_status_and_rls_checks;
