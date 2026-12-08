-- Target: Diary. Portal cancellation closes only an unconfirmed admission request.
CREATE OR REPLACE FUNCTION public.receive_admission(p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare incoming public.admission_requests;existing public.admission_requests;
begin
 if p_payload->>'source_project' is distinct from 'dxvqiiawthxwkypvsxci' then raise exception 'Origem inválida';end if;
 incoming=jsonb_populate_record(null::public.admission_requests,p_payload);incoming.request_kind=coalesce(incoming.request_kind,'matricula');
 if incoming.id is null or incoming.protocol is null or incoming.source_updated_at is null or incoming.student_name is null then raise exception 'Solicitação incompleta';end if;
 perform pg_advisory_xact_lock(hashtextextended('admission:'||incoming.id::text,0));
 select * into existing from public.admission_requests where id=incoming.id for update;
 if existing.id is not null and (existing.source_project<>incoming.source_project or existing.protocol<>incoming.protocol) then raise exception 'Identificador de origem conflitante';end if;
 if existing.id is null then
  insert into public.admission_requests(id,source_project,protocol,school_id,academic_year,student_name,birth_date,guardian_name,guardian_contact,source_status,source_updated_at,request_kind,stage,grade,shift) values(incoming.id,incoming.source_project,incoming.protocol,incoming.school_id,incoming.academic_year,incoming.student_name,incoming.birth_date,incoming.guardian_name,incoming.guardian_contact,incoming.source_status,incoming.source_updated_at,incoming.request_kind,incoming.stage,incoming.grade,incoming.shift);
  insert into public.admission_events(school_id,request_id,status,note) values(incoming.school_id,incoming.id,'recebida','Solicitação recebida do portal; matrícula ainda não confirmada.');
 elsif incoming.source_updated_at>existing.source_updated_at and existing.status not in('matriculada','cancelada') then
  if incoming.school_id<>existing.school_id or incoming.academic_year<>existing.academic_year then raise exception 'Mudança de escola ou ano exige análise manual';end if;
  update public.admission_requests set student_name=incoming.student_name,birth_date=incoming.birth_date,guardian_name=incoming.guardian_name,guardian_contact=incoming.guardian_contact,source_status=incoming.source_status,source_updated_at=incoming.source_updated_at,request_kind=incoming.request_kind,stage=incoming.stage,grade=incoming.grade,shift=incoming.shift where id=incoming.id;
 elsif incoming.source_updated_at>existing.source_updated_at then
  update public.admission_requests set source_status=incoming.source_status,source_updated_at=incoming.source_updated_at where id=incoming.id;
 end if;
 if incoming.source_status='cancelado' then
  select * into existing from public.admission_requests where id=incoming.id for update;
  if existing.status not in('matriculada','cancelada') and incoming.source_updated_at>=existing.source_updated_at then
   update public.admission_requests set status='cancelada',note='Solicitação cancelada pelo responsável no portal.' where id=incoming.id;
   insert into public.admission_events(school_id,request_id,status,note)
    values(existing.school_id,existing.id,'cancelada','Solicitação cancelada pelo responsável no portal.');
  end if;
 end if;
 return jsonb_build_object('id',incoming.id,'received',true);
end$function$;
