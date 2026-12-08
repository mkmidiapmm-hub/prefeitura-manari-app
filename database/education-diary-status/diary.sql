-- Target: diario-manari (fuinhvqwmwmjxxjvmhfs).
-- Private, durable return queue. Public clients cannot read credentials or queue data.
create schema portal_status_sync;
revoke all on schema portal_status_sync from public,anon,authenticated;
create sequence portal_status_sync.revisions;
create table portal_status_sync.outbox (
  request_id uuid primary key references public.admission_requests(id) on delete cascade,
  event_id uuid not null,
  revision bigint not null,
  payload jsonb not null,
  net_id bigint,
  attempts integer not null default 0,
  delivered boolean not null default false,
  last_error text,
  next_attempt timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table portal_status_sync.enqueue_errors (
  id bigint generated always as identity primary key,
  request_id uuid,
  event_id uuid,
  sqlstate text not null,
  created_at timestamptz not null default now()
);
alter table portal_status_sync.outbox enable row level security;
alter table portal_status_sync.enqueue_errors enable row level security;
revoke all on all tables in schema portal_status_sync from public,anon,authenticated;
revoke all on all sequences in schema portal_status_sync from public,anon,authenticated;

create function portal_status_sync.enqueue() returns trigger
language plpgsql security definer set search_path='' as $function$
declare r public.admission_requests; version bigint;
begin
  if new.status not in ('em_analise','pendencia','matriculada','cancelada') then return new; end if;
  select * into r from public.admission_requests where id=new.request_id;
  if r.source_project is distinct from 'dxvqiiawthxwkypvsxci' then return new; end if;
  version=nextval('portal_status_sync.revisions');
  insert into portal_status_sync.outbox(request_id,event_id,revision,payload)
  values(r.id,new.id,version,jsonb_build_object(
    'source_project','fuinhvqwmwmjxxjvmhfs','event_id',new.id,'revision',version,
    'request_id',r.id,'protocol',r.protocol,'school_id',r.school_id,'status',new.status,
    'note',coalesce(new.note,''),'event_at',new.created_at,
    'enrollment_confirmed',r.enrollment_id is not null
  )) on conflict(request_id) do update set event_id=excluded.event_id,revision=excluded.revision,
    payload=excluded.payload,net_id=null,attempts=0,delivered=false,last_error=null,
    next_attempt=now(),updated_at=now();
  return new;
exception when others then
  -- A delivery failure never undoes a school's academic decision.
  begin
    insert into portal_status_sync.enqueue_errors(request_id,event_id,sqlstate)
      values(new.request_id,new.id,SQLSTATE);
  exception when others then
    raise log 'Portal status queue failed (%)',SQLSTATE;
  end;
  return new;
end $function$;
create trigger portal_status_sync_enqueue after insert on public.admission_events
  for each row execute function portal_status_sync.enqueue();

create function portal_status_sync.dispatch() returns integer
language plpgsql security definer set search_path='' as $function$
declare item record; key text; sent integer=0; number bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('portal_status_sync.dispatch',0));
  select decrypted_secret into key from vault.decrypted_secrets where name='portal_status_integration_key';
  if key is null then return 0; end if;
  update portal_status_sync.outbox o set delivered=true,last_error=null
    from net._http_response r where o.net_id=r.id and not o.delivered
      and r.status_code between 200 and 299 and not coalesce(r.timed_out,false)
      and r.error_msg is null
      and case when r.content is json object then r.content::jsonb->>'received'='true' else false end;
  -- Show the portal's acknowledged situation in the Diary, without emitting another decision.
  with replies as materialized (
    select id,case when content is json object then content::jsonb else '{}'::jsonb end body
      from net._http_response
  ), acknowledgements as materialized (
    select id,body->>'portal_status' portal_status,body->>'received' received,
      case when pg_input_is_valid(body->>'portal_updated_at','timestamp with time zone')
        then (body->>'portal_updated_at')::timestamptz else null end portal_updated_at
      from replies
  )
  update public.admission_requests a set source_status=r.portal_status,source_updated_at=r.portal_updated_at
    from portal_status_sync.outbox o join acknowledgements r on r.id=o.net_id
    where a.id=o.request_id and o.delivered and r.received='true'
      and r.portal_status in ('recebido','agendado','documentos_pendentes','confirmado',
        'aguardando_vaga','em_analise','cancelado') and r.portal_updated_at is not null
      and (a.source_updated_at is null or a.source_updated_at<=r.portal_updated_at)
      and (a.source_status is distinct from r.portal_status or a.source_updated_at is distinct from r.portal_updated_at);
  update portal_status_sync.outbox o set net_id=null,
    last_error=left(concat_ws(': ',case when r.timed_out then 'timeout'
      when r.status_code is null then 'erro de rede' else 'HTTP '||r.status_code end,
      nullif(coalesce(r.error_msg,r.content),'')),1000),
    next_attempt=case when o.attempts>=12 or r.status_code in (400,401,403,404,422)
      then 'infinity'::timestamptz else now()+make_interval(mins=>least(60,greatest(1,o.attempts*2))) end
    from net._http_response r where o.net_id=r.id and not o.delivered
      and (r.status_code is null or r.status_code not between 200 and 299
        or coalesce(r.timed_out,false) or r.error_msg is not null
        or (r.status_code between 200 and 299 and not coalesce(
          case when r.content is json object then r.content::jsonb->>'received'='true' else false end,false)));
  update portal_status_sync.outbox set net_id=null,last_error='sem confirmação em 10 minutos',
    next_attempt=case when attempts>=12 then 'infinity'::timestamptz else now() end
    where not delivered and net_id is not null and updated_at<now()-interval '10 minutes';
  for item in select request_id,payload from portal_status_sync.outbox
    where not delivered and net_id is null and next_attempt<=now()
    order by updated_at limit 20 for update skip locked
  loop
    number=net.http_post(
      url:='https://dxvqiiawthxwkypvsxci.supabase.co/functions/v1/education-diary-status',
      headers:=jsonb_build_object('Content-Type','application/json','X-Integration-Key',key),
      body:=item.payload,timeout_milliseconds:=10000);
    update portal_status_sync.outbox set net_id=number,attempts=attempts+1,updated_at=now()
      where request_id=item.request_id;
    sent=sent+1;
  end loop;
  return sent;
end $function$;
revoke all on function portal_status_sync.enqueue(),portal_status_sync.dispatch() from public,anon,authenticated;
select cron.schedule('manari-portal-admission-status','* * * * *','select portal_status_sync.dispatch();');
