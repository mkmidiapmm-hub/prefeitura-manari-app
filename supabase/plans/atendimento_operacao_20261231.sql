-- Aplicado e validado no projeto Manari em 31/12/2026. Não reaplicar: o patch exige as definições anteriores.

create or replace function public.manari_can_attend(p_service text) returns boolean language sql stable security invoker set search_path='' as $fn$
 select coalesce(p_service in ('esic','ouvidoria'),false) and auth.uid() is not null and exists(
 select 1 from public.portal_staff_members s where s.user_id=auth.uid() and s.active
 and (s.role='admin' or (s.role='manager' and s.can_manage_documents and p_service=any(s.modules))));
$fn$;
revoke execute on function public.manari_can_attend(text) from public,anon;
grant execute on function public.manari_can_attend(text) to authenticated,service_role;
alter policy digital_admin_read on public.manari_digital_requests using (public.is_portal_admin() or (module='esic' and public.manari_can_attend('esic')));
alter policy digital_admin_history_read on public.manari_digital_events using (public.is_portal_admin() or (public.manari_can_attend('esic') and exists(select 1 from public.manari_digital_requests r where r.id=request_id and r.module='esic')));
alter policy esic_workflow_event_read on public.manari_esic_events using (exists(select 1 from public.manari_digital_requests r where r.id=request_id and (r.citizen_id=(select auth.uid()) or public.is_portal_admin() or (r.module='esic' and public.manari_can_attend('esic')))));
alter policy esic_appeal_owner_read on public.manari_digital_appeals using (citizen_id=(select auth.uid()) or public.is_portal_admin() or public.manari_can_attend('esic'));
alter policy ouvidoria_read on public.manari_ouvidoria_requests using (citizen_id=(select auth.uid()) or public.manari_can_attend('ouvidoria'));
alter policy ouvidoria_event_read on public.manari_ouvidoria_events using (exists(select 1 from public.manari_ouvidoria_requests r where r.id=request_id and (r.citizen_id=(select auth.uid()) or public.manari_can_attend('ouvidoria'))));
do $patch$ declare x record;src text;newsrc text;service text;cnt int:=0;begin
 for x in select n.nspname schema,p.proname,pg_get_functiondef(p.oid) def from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='public' and p.proname in ('manari_digital_admin_action','manari_digital_admin_dashboard','manari_esic_extend','manari_esic_decide','manari_esic_snapshot','manari_esic_configure','manari_ouvidoria_act')) or (n.nspname='manari_ouvidoria_private' and p.proname in ('mailbox','mail_detail','mail_act')) loop
 src:=x.def;
 if x.proname='manari_esic_configure' then
   if strpos(src,'user_id=v and active and role=''admin''')=0 then raise exception 'Unexpected config definition';end if;
   newsrc:=replace(src,'user_id=v and active and role=''admin''','user_id=v and active and (role=''admin'' or (role=''manager'' and can_manage_documents and ''esic''=any(modules)))');
   newsrc:=replace(newsrc,'Escolha contas administrativas ativas','Escolha contas autorizadas do e-SIC');
 else
   service:=case when x.schema='manari_ouvidoria_private' or x.proname='manari_ouvidoria_act' then 'ouvidoria' else 'esic' end;
   if strpos(src,'public.is_portal_admin()')=0 then raise exception 'Unexpected function definition %',x.proname;end if;
   newsrc:=replace(src,'public.is_portal_admin()',format('public.manari_can_attend(%L)',service));
   if x.proname='manari_esic_snapshot' then
      newsrc:=replace(newsrc,'''administration'',case when v_admin','''administration'',case when public.is_portal_admin()');
      newsrc:=replace(newsrc,'p.active and p.role=''admin''','p.active and (p.role=''admin'' or (p.role=''manager'' and p.can_manage_documents and ''esic''=any(p.modules)))');
   end if;
 end if;
 if newsrc=src then raise exception 'No patch %',x.proname;end if;
 execute newsrc;cnt:=cnt+1;
 end loop;
 if cnt<>10 then raise exception 'Unexpected function count %',cnt;end if;
end $patch$;
