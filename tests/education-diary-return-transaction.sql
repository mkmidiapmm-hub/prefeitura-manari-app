-- Run on diario-manari. No network dispatch; all academic fixtures are rolled back.
begin;
do $test$
declare
  rid uuid=gen_random_uuid(); cancel_id uuid=gen_random_uuid(); stale_id uuid=gen_random_uuid();
  actor uuid; school uuid; classroom uuid=gen_random_uuid(); payload jsonb; result jsonb;
  student_count integer; enrollment_count integer; error_count integer; old_time timestamptz;
begin
  select user_id into actor from public.memberships where role='admin' and school_id is null limit 1;
  select id into school from public.schools where active order by id limit 1;
  if actor is null or school is null then raise exception 'Existing administrator and school required'; end if;
  select count(*) into student_count from public.students;
  select count(*) into enrollment_count from public.enrollments;
  select count(*) into error_count from portal_status_sync.enqueue_errors;
  old_time=clock_timestamp()-interval '1 hour';
  payload=jsonb_build_object('id',rid,'source_project','dxvqiiawthxwkypvsxci',
    'protocol','TESTE-TECNICO-'||rid::text,'school_id',school,'academic_year',2027,
    'student_name','TESTE TÉCNICO — NÃO É ALUNO','birth_date','2000-01-01',
    'guardian_name','Responsável de teste','guardian_contact','00000000000',
    'source_status','recebido','source_updated_at',old_time,'request_kind','matricula',
    'stage','fundamental','grade','1º ano','shift','manha');
  perform public.receive_admission(payload);
  if exists(select 1 from portal_status_sync.outbox where request_id=rid) then
    raise exception 'Receipt incorrectly treated as enrollment decision'; end if;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated')::text,true);
  execute 'set local role authenticated';
  perform public.update_admission(rid,'em_analise','Conferência técnica.');
  execute 'reset role';
  if (select o.payload->>'status' from portal_status_sync.outbox o where request_id=rid)<>'em_analise'
    then raise exception 'Analysis not queued'; end if;
  execute 'set local role authenticated';
  perform public.update_admission(rid,'pendencia','Apresentar o documento solicitado.');
  execute 'reset role';
  if (select o.payload->>'note' from portal_status_sync.outbox o where request_id=rid)<>'Apresentar o documento solicitado.'
    then raise exception 'Guidance not preserved'; end if;

  insert into public.classrooms(id,school_id,name,academic_year,stage,shift)
    values(classroom,school,'TESTE TÉCNICO '||rid::text,2027,'Ensino fundamental','Matutino');
  execute 'set local role authenticated';
  perform public.update_admission(rid,'matriculada','Confirmação técnica.',classroom,'TESTE-'||rid::text);
  execute 'reset role';
  if (select count(*) from public.students)<>student_count+1
    or (select count(*) from public.enrollments)<>enrollment_count+1
    then raise exception 'Unexpected enrollment count'; end if;
  if (select o.payload->'enrollment_confirmed' from portal_status_sync.outbox o where request_id=rid)<>'true'::jsonb
    then raise exception 'Real confirmation not reflected in payload'; end if;
  if (select count(*) from portal_status_sync.outbox where request_id=rid)<>1
    then raise exception 'Decision queue duplicated'; end if;
  perform public.receive_admission(payload||jsonb_build_object('source_status','cancelado','source_updated_at',clock_timestamp()));
  if (select status from public.admission_requests where id=rid)<>'matriculada'
    or (select count(*) from public.enrollments)<>enrollment_count+1
    then raise exception 'Portal cancellation erased a confirmed enrollment'; end if;

  payload=payload||jsonb_build_object('id',cancel_id,'protocol','TESTE-TECNICO-'||cancel_id::text);
  perform public.receive_admission(payload);
  payload=payload||jsonb_build_object('source_status','cancelado','source_updated_at',clock_timestamp());
  perform public.receive_admission(payload);
  perform public.receive_admission(payload);
  if (select status from public.admission_requests where id=cancel_id)<>'cancelada'
    or (select count(*) from public.admission_events where request_id=cancel_id)<>2
    then raise exception 'Cancellation missing or duplicated'; end if;
  payload=payload||jsonb_build_object('id',stale_id,'protocol','TESTE-TECNICO-'||stale_id::text,
    'source_status','recebido','source_updated_at',clock_timestamp());
  perform public.receive_admission(payload);
  perform public.receive_admission(payload||jsonb_build_object('source_status','cancelado','source_updated_at',old_time));
  if (select status from public.admission_requests where id=stale_id)<>'recebida'
    then raise exception 'Stale source cancellation accepted'; end if;
  -- Even a malformed HTTP 200 must be retried rather than treated as delivery.
  insert into net._http_response(id,status_code,content,timed_out,created)
    values(-900001,200,'<html>Invalid upstream response</html>',false,now());
  update portal_status_sync.outbox set net_id=-900001,attempts=1 where request_id=rid;
  perform portal_status_sync.dispatch();
  if (select delivered from portal_status_sync.outbox where request_id=rid)
    or (select last_error from portal_status_sync.outbox where request_id=rid) is null
    then raise exception 'Malformed acknowledgement accepted or lost'; end if;
  if (select count(*) from portal_status_sync.enqueue_errors)<>error_count then raise exception 'Queue error'; end if;
  execute 'set local role authenticated';
  if has_schema_privilege(current_user,'portal_status_sync','usage') then
    raise exception 'Queue schema exposed to authenticated user'; end if;
  execute 'reset role';
end $test$;
rollback;
select 'passed' as diary_return_and_enrollment_checks;
