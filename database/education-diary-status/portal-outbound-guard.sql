-- Target: portal. Preserve the current dispatcher and avoid echoing received decisions.
CREATE OR REPLACE FUNCTION diary_sync.enqueue()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if current_setting('diary_sync.from_diary',true)='true' then return new;end if;
 if new.service<>'matricula' or new.school_year not between 2027 and 2100 then return new;end if;
 insert into diary_sync.outbox(request_id,payload) values(new.id,jsonb_build_object('id',new.id,'source_project','dxvqiiawthxwkypvsxci','protocol',new.protocol,'school_id',new.school_id,'academic_year',new.school_year,'student_name',new.student_name,'birth_date',new.birth_date,'guardian_name',new.guardian_name,'guardian_contact',new.phone,'request_kind',new.request_kind,'stage',new.stage,'grade',new.grade,'shift',new.shift,'source_status',new.status,'source_updated_at',coalesce(new.updated_at,new.created_at,now()))) on conflict(request_id) do update set payload=excluded.payload,net_id=null,attempts=0,delivered=false,last_error=null,next_attempt=now(),updated_at=now();
 return new;
exception when others then
 begin
  insert into diary_sync.enqueue_errors(entity,kind,sqlstate,message) values(new.id,'matricula',SQLSTATE,SQLERRM);
 exception when others then null;
 end;
 raise log 'diary_sync enqueue failed (%). Existing request preserved.',SQLSTATE;
 return new;
end $function$;

CREATE OR REPLACE FUNCTION education_private.act(p_id uuid, p_status text, p_note text, p_slot uuid DEFAULT NULL::uuid)
 RETURNS edu_requests
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.edu_requests; t public.edu_slots; owner_cancel boolean; newslot uuid;
begin
 if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
 select * into r from public.edu_requests where id=p_id for update;
 if not found then raise exception 'Pedido não encontrado'; end if;
 owner_cancel:=r.user_id=auth.uid() and p_status='cancelado' and r.status in ('recebido','agendado','documentos_pendentes','aguardando_vaga','em_analise');
 if not owner_cancel and not education_private.school(r.school_id) then raise exception 'Acesso não autorizado'; end if;
 if r.status='cancelado' then raise exception 'Este pedido já foi cancelado'; end if;
 if length(trim(coalesce(p_note,'')))<5 or length(p_note)>2000 then raise exception 'Informe uma orientação de 5 a 2000 caracteres para o responsável'; end if;
 if r.service='matricula' then
  if p_status not in ('recebido','agendado','em_analise','documentos_pendentes','confirmado','aguardando_vaga','cancelado') then raise exception 'Situação inválida para matrícula'; end if;
 elsif p_status not in ('recebido','em_analise','documentos_pendentes','resolvido','cancelado') then raise exception 'Situação inválida para este serviço'; end if;
 if p_status is null then raise exception 'Selecione a situação'; end if;
 newslot:=case when p_status='cancelado' then null when p_status='agendado' then coalesce(p_slot,r.slot_id) else r.slot_id end;
 if p_status='agendado' and newslot is null then raise exception 'Selecione um horário para agendar'; end if;
 perform 1 from public.edu_slots where id=any(array[r.slot_id,newslot]) order by id for update;
 if newslot is distinct from r.slot_id then
  if newslot is not null then
   select * into t from public.edu_slots where id=newslot and school_id=r.school_id and active and starts_at>now();
   if not found or t.booked>=t.capacity then raise exception 'Horário indisponível'; end if;
   update public.edu_slots set booked=booked+1 where id=newslot;
  end if;
  if r.slot_id is not null then update public.edu_slots set booked=booked-1 where id=r.slot_id; end if;
 end if;
 update public.edu_requests set status=p_status,slot_id=newslot,updated_at=now() where id=r.id returning * into r;
 insert into public.edu_request_events(request_id,status,note,created_by) values(r.id,r.status,trim(p_note),auth.uid());
 return r;
end $function$;
