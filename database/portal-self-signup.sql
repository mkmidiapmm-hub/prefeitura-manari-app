-- Cadastro próprio + autorização pelo administrador (18/12/2026).
-- A pessoa cria a própria conta (e-mail e senha) em /cadastro.html e envia o pedido de acesso.
-- O administrador só aprova: o vínculo com o setor é criado direto, sem link de convite.
-- Convites antigos continuam funcionando (accept_portal_invite não muda).
begin;

create or replace function portal_private.grant_portal_access(p_email text,p_full_name text,p_department text,p_role text)
returns public.portal_staff_members language plpgsql security definer set search_path='' as $$
declare d public.portal_departments%rowtype; u uuid; s public.portal_staff_members%rowtype; e text:=lower(trim(p_email));
begin
 if auth.uid() is null or not public.is_portal_admin() then raise exception 'Acesso negado'; end if;
 if p_role not in('staff','manager','admin') then raise exception 'Perfil inválido'; end if;
 if nullif(trim(p_full_name),'') is null then raise exception 'Nome obrigatório'; end if;
 select * into d from public.portal_departments where code=p_department and active;
 if d.code is null then raise exception 'Setor inválido'; end if;
 select id into u from auth.users where lower(email)=e;
 if u is null then raise exception 'Esta pessoa ainda não criou a conta com este e-mail. Peça que ela entre em "Criar minha conta" e depois aprove o pedido.'; end if;
 if exists(select 1 from public.portal_staff_members where user_id=u) then raise exception 'Esta conta já tem acesso ao portal. Para mudar o setor ou a função, ajuste o responsável existente.'; end if;
 insert into public.portal_staff_members(user_id,department,role,modules,can_manage_documents,can_manage_payslips,active,full_name,email)
 values(u,d.name,p_role,d.modules,d.can_manage_documents,d.can_manage_payslips,true,trim(p_full_name),e) returning * into s;
 -- Convites pendentes do mesmo e-mail deixam de valer: o acesso já foi liberado.
 update public.portal_staff_invites set expires_at=now() where email=e and accepted_at is null and expires_at>now();
 insert into public.portal_audit_log(user_id,action,entity_type,entity_id,details)
 values(auth.uid(),'grant_access','portal_staff_members',u::text,jsonb_build_object('department',d.code,'role',p_role));
 return s;
end $$;
revoke all on function portal_private.grant_portal_access(text,text,text,text) from public,anon;
grant execute on function portal_private.grant_portal_access(text,text,text,text) to authenticated;

create or replace function public.admin_grant_portal_access(p_email text,p_full_name text,p_department_code text,p_role text default 'staff')
returns jsonb language sql security invoker set search_path='' as $$
 select jsonb_build_object('status','granted','department',s.department,'role',s.role,'email',s.email)
 from portal_private.grant_portal_access(p_email,p_full_name,p_department_code,p_role) s
$$;
revoke all on function public.admin_grant_portal_access(text,text,text,text) from public,anon;
grant execute on function public.admin_grant_portal_access(text,text,text,text) to authenticated;

-- Aprovação de pedidos: libera o acesso direto, sem gerar convite.
create or replace function portal_private.review_access_request(p_id uuid,p_action text,p_department text,p_role text) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.portal_access_requests%rowtype; unit_name text; s public.portal_staff_members%rowtype;
begin
 if auth.uid() is null or not public.is_portal_admin() then raise exception 'Acesso negado';end if;
 select * into r from public.portal_access_requests where id=p_id for update;
 if r.id is null or r.status<>'pending' then raise exception 'Solicitação não disponível';end if;
 if p_action='reject' then
 update public.portal_access_requests set status='rejected',reviewed_by=auth.uid(),reviewed_at=now() where id=p_id;
 return jsonb_build_object('status','rejected');
 end if;
 if p_action<>'approve' or p_role not in('staff','manager') then raise exception 'Aprovação inválida';end if;
 if not exists(select 1 from public.portal_departments where code=p_department and active) then
 unit_name=case p_department when 'mulher' then 'Coordenadoria da Mulher' when 'comunicacao' then 'Comunicação' when 'tributos' then 'Tributos' when 'cras' then 'CRAS' when 'creas' then 'CREAS' when 'planejamento' then 'Planejamento' else null end;
 if unit_name is null then raise exception 'Área inválida';end if;
 insert into public.portal_departments(code,name,description,modules,can_manage_documents,can_manage_payslips,sort_order)
 values(p_department,unit_name,'Área com acesso próprio. Vinculação institucional informada no cadastro, sujeita à confirmação.',array[]::text[],true,false,100);
 end if;
 s=portal_private.grant_portal_access(r.email,r.full_name,p_department,p_role);
 update public.portal_access_requests set status='approved',reviewed_by=auth.uid(),reviewed_at=now(),approved_department=p_department,approved_role=p_role where id=p_id;
 return jsonb_build_object('status','approved','granted',true,'department',s.department,'role',s.role);
end $$;
revoke all on function portal_private.review_access_request(uuid,text,text,text) from public;
grant execute on function portal_private.review_access_request(uuid,text,text,text) to authenticated;

commit;
