-- Target: Manari conectado (dxvqiiawthxwkypvsxci).
-- The dedicated credential is provisioned separately; this migration contains no secrets.
alter table public.edu_request_events add column origin text not null default 'portal'
  check (origin in ('portal','diario'));
alter table public.edu_request_events alter column created_by drop not null;
alter table public.edu_request_events add constraint edu_event_authorship check (
  (origin='portal' and created_by is not null) or (origin='diario' and created_by is null)
);
create table diary_sync.status_config (
  singleton boolean primary key default true check (singleton),
  secret_hash text not null check (secret_hash ~ '^[0-9a-f]{64}$'),
  enabled boolean not null default false
);
create table diary_sync.status_receipts (
  event_id uuid primary key,
  request_id uuid not null,
  revision bigint not null check (revision > 0),
  event_at timestamptz not null,
  status text not null check (status in ('em_analise','pendencia','matriculada','cancelada')),
  outcome text not null check (outcome in ('applied','stale','conflict','missing')),
  received_at timestamptz not null default now()
);
create index status_receipts_request_revision on diary_sync.status_receipts(request_id,revision desc);
alter table diary_sync.status_config enable row level security;
alter table diary_sync.status_receipts enable row level security;
revoke all on diary_sync.status_config,diary_sync.status_receipts from public,anon,authenticated;
grant usage on schema diary_sync to service_role;
grant select on diary_sync.status_config to service_role;
grant select,insert on diary_sync.status_receipts to service_role;
grant select,update on public.edu_requests,public.edu_slots to service_role;
grant select,insert on public.edu_request_events to service_role;

create function public.edu_receive_diary_status(p_payload jsonb,p_key text) returns jsonb
language plpgsql security invoker set search_path='' as $function$
declare
  r public.edu_requests;
  last_receipt diary_sync.status_receipts;
  incoming_event uuid;
  incoming_id uuid;
  incoming_school uuid;
  incoming_revision bigint;
  incoming_time timestamptz;
  incoming_status text;
  portal_status text;
  message text;
  result text='applied';
  previous_origin text;
begin
  if p_key is null or not exists (
    select 1 from diary_sync.status_config
    where enabled and secret_hash=encode(extensions.digest(p_key,'sha256'),'hex')
  ) then raise exception using errcode='28000',message='Não autorizado'; end if;
  if jsonb_typeof(p_payload) is distinct from 'object'
    or p_payload->>'source_project' is distinct from 'fuinhvqwmwmjxxjvmhfs'
    or exists(select 1 from jsonb_object_keys(p_payload) k where k not in
      ('source_project','event_id','revision','request_id','protocol','school_id','status','note','event_at','enrollment_confirmed'))
  then raise exception using errcode='22023',message='Origem ou campos inválidos'; end if;
  incoming_event=(p_payload->>'event_id')::uuid;
  incoming_id=(p_payload->>'request_id')::uuid;
  incoming_school=(p_payload->>'school_id')::uuid;
  incoming_revision=(p_payload->>'revision')::bigint;
  incoming_time=(p_payload->>'event_at')::timestamptz;
  incoming_status=p_payload->>'status';
  portal_status=case incoming_status when 'em_analise' then 'em_analise'
    when 'pendencia' then 'documentos_pendentes' when 'matriculada' then 'confirmado'
    when 'cancelada' then 'cancelado' end;
  if incoming_event is null or incoming_id is null or incoming_school is null
    or incoming_revision is null or incoming_revision<=0 or incoming_time is null
    or not isfinite(incoming_time) or incoming_time>clock_timestamp()+interval '5 minutes'
    or portal_status is null or length(coalesce(p_payload->>'protocol','')) not between 1 and 80
    or jsonb_typeof(p_payload->'note') is distinct from 'string'
    or length(p_payload->>'note')>2000
    or jsonb_typeof(p_payload->'enrollment_confirmed') is distinct from 'boolean'
    or (incoming_status='matriculada' and p_payload->'enrollment_confirmed' is distinct from 'true'::jsonb)
  then raise exception using errcode='22023',message='Decisão incompleta'; end if;

  perform pg_advisory_xact_lock(hashtextextended('portal-diary-status:'||incoming_id::text,0));
  select * into r from public.edu_requests where id=incoming_id for update;
  if r.id is not null and (r.service<>'matricula' or r.protocol is distinct from p_payload->>'protocol'
    or r.school_id is distinct from incoming_school)
  then raise exception using errcode='22023',message='Solicitação de origem divergente'; end if;
  if exists(select 1 from diary_sync.status_receipts where event_id=incoming_event) then
    if exists(select 1 from diary_sync.status_receipts where event_id=incoming_event and request_id<>incoming_id)
    then raise exception using errcode='22023',message='Identificador de evento divergente'; end if;
    return jsonb_build_object('received',true,'applied',false,'outcome','duplicate',
      'portal_status',r.status,'portal_updated_at',r.updated_at);
  end if;
  if r.id is null then result='missing';
  else
    select * into last_receipt from diary_sync.status_receipts
      where request_id=r.id and outcome='applied' order by revision desc limit 1;
    if incoming_revision<=coalesce(last_receipt.revision,0)
      or incoming_time<r.created_at
      or (incoming_time<r.updated_at and r.updated_at is distinct from last_receipt.event_at)
    then result='stale';
    elsif (r.status='cancelado' and portal_status<>'cancelado')
      or (r.status='confirmado' and portal_status<>'confirmado')
    then result='conflict';
    end if;
  end if;
  if result='applied' then
    if portal_status='cancelado' and r.slot_id is not null then
      perform 1 from public.edu_slots where id=r.slot_id for update;
      update public.edu_slots set booked=greatest(0,booked-1) where id=r.slot_id;
    end if;
    previous_origin=current_setting('diary_sync.from_diary',true);
    perform set_config('diary_sync.from_diary','true',true);
    update public.edu_requests set status=portal_status,updated_at=incoming_time,
      slot_id=case when portal_status='cancelado' then null else slot_id end where id=r.id;
    perform set_config('diary_sync.from_diary',coalesce(previous_origin,''),true);
    message='Diário Eletrônico: '||case incoming_status
      when 'em_analise' then 'solicitação em análise.'
      when 'pendencia' then 'documentação pendente.'
      when 'matriculada' then 'matrícula confirmada pela escola.'
      when 'cancelada' then 'solicitação cancelada.' end;
    if length(trim(p_payload->>'note'))>0 then
      message=left(message||' '||trim(p_payload->>'note'),2000);
    end if;
    insert into public.edu_request_events(request_id,status,note,created_at,origin)
      values(r.id,portal_status,message,incoming_time,'diario');
  end if;
  insert into diary_sync.status_receipts(event_id,request_id,revision,event_at,status,outcome)
    values(incoming_event,incoming_id,incoming_revision,incoming_time,incoming_status,result);
  return jsonb_build_object('received',true,'applied',result='applied','outcome',result,
    'portal_status',case when result='applied' then portal_status else r.status end,
    'portal_updated_at',case when result='applied' then incoming_time else r.updated_at end);
end $function$;
revoke all on function public.edu_receive_diary_status(jsonb,text) from public,anon,authenticated;
grant execute on function public.edu_receive_diary_status(jsonb,text) to service_role;
