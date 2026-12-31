-- Executar em uma única transação no Supabase real; nenhum protocolo de teste deve persistir.
begin;

insert into auth.users(id,aud,role,email,raw_app_meta_data,raw_user_meta_data) values ('a6c046c7-78dd-4b73-8d53-c93f4c4da101','authenticated','authenticated','ativacao-teste-0@example.invalid','{}','{}'),('a6c046c7-78dd-4b73-8d53-c93f4c4da102','authenticated','authenticated','ativacao-teste-1@example.invalid','{}','{}'),('a6c046c7-78dd-4b73-8d53-c93f4c4da103','authenticated','authenticated','ativacao-teste-2@example.invalid','{}','{}'),('a6c046c7-78dd-4b73-8d53-c93f4c4da104','authenticated','authenticated','ativacao-teste-3@example.invalid','{}','{}');
insert into public.portal_staff_members(user_id,role,modules,active) values ('a6c046c7-78dd-4b73-8d53-c93f4c4da102','manager',array['esic'],true),('a6c046c7-78dd-4b73-8d53-c93f4c4da103','manager',array['ouvidoria'],true),('a6c046c7-78dd-4b73-8d53-c93f4c4da104','manager',array['contratos'],true);
set local role authenticated;
set local request.jwt.claims='{"sub":"a6c046c7-78dd-4b73-8d53-c93f4c4da101","role":"authenticated"}';
insert into public.manari_digital_requests(citizen_id,module,subject,description,requested_department_code) values(auth.uid(),'esic','ATIVACAO TESTE ISOLADO ESIC','Pedido fictício para validar o fluxo.','educacao');
select set_config('test.esic_id',(select id::text from public.manari_digital_requests where subject='ATIVACAO TESTE ISOLADO ESIC'),true);
do $$declare v jsonb;begin
 if public.manari_can_attend('esic') then raise exception 'FAIL citizen permission';end if;
 v:=public.manari_ouvidoria_submit('sugestao','ATIVACAO TESTE ISOLADO OUV','Relato fictício para validar o fluxo.','educacao',null,false);
 perform set_config('test.ouv_id',(select id::text from public.manari_ouvidoria_requests where protocol=v->>'protocol'),true);
end $$;
set local request.jwt.claims='{"sub":"a6c046c7-78dd-4b73-8d53-c93f4c4da102","role":"authenticated"}';
do $$declare e uuid:=current_setting('test.esic_id')::uuid;o uuid:=current_setting('test.ouv_id')::uuid;s jsonb;begin
 if not public.manari_can_attend('esic') or public.manari_can_attend('ouvidoria') or public.is_portal_admin() then raise exception 'FAIL esic scope';end if;
 if not exists(select 1 from public.manari_digital_requests where id=e) or exists(select 1 from public.manari_ouvidoria_requests where id=o) then raise exception 'FAIL esic isolation';end if;
 perform public.manari_digital_admin_dashboard();perform public.manari_esic_extend(e,'Justificativa fictícia para teste da prorrogação.');perform public.manari_digital_admin_action(e,'responder',null,'Resposta fictícia pelo operador do e-SIC.');
 s:=public.manari_esic_snapshot(array[e]);if s->'administration' is distinct from 'null'::jsonb or jsonb_array_length(s->'requests')<>1 then raise exception 'FAIL admin settings isolation';end if;
 if not exists(select 1 from public.manari_esic_history(e)) then raise exception 'FAIL esic history';end if;
 begin perform public.manari_ouvidoria_act(o,'responder','Não deve ser permitido.');raise exception 'FAIL cross action';exception when insufficient_privilege then null;end;
 begin perform public.manari_esic_configure('{}');raise exception 'FAIL privileged configuration';exception when insufficient_privilege then null;end;
end $$;
set local request.jwt.claims='{"sub":"a6c046c7-78dd-4b73-8d53-c93f4c4da103","role":"authenticated"}';
do $$declare e uuid:=current_setting('test.esic_id')::uuid;o uuid:=current_setting('test.ouv_id')::uuid;begin
 if not public.manari_can_attend('ouvidoria') or public.manari_can_attend('esic') or public.is_portal_admin() then raise exception 'FAIL ouvidoria scope';end if;
 if exists(select 1 from public.manari_digital_requests where id=e) or not exists(select 1 from public.manari_ouvidoria_requests where id=o) then raise exception 'FAIL ouv isolation';end if;
 perform public.manari_ouvidoria_list();perform public.manari_ouvidoria_act(o,'encaminhar','educacao');perform public.manari_ouvidoria_act(o,'responder','Resposta fictícia pelo operador da Ouvidoria.');perform public.manari_ouvidoria_act(o,'arquivar',null);
 begin perform public.manari_digital_admin_dashboard();raise exception 'FAIL cross dashboard';exception when insufficient_privilege then null;end;
end $$;
set local request.jwt.claims='{"sub":"a6c046c7-78dd-4b73-8d53-c93f4c4da104","role":"authenticated"}';
do $$begin
 if public.manari_can_attend('esic') or public.manari_can_attend('ouvidoria') then raise exception 'FAIL other staff';end if;
 if exists(select 1 from public.manari_digital_requests where id=current_setting('test.esic_id')::uuid) or exists(select 1 from public.manari_ouvidoria_requests where id=current_setting('test.ouv_id')::uuid) then raise exception 'FAIL other records';end if;
end $$;
set local request.jwt.claims='{"sub":"a6c046c7-78dd-4b73-8d53-c93f4c4da101","role":"authenticated"}';
do $$begin
 if (select status from public.manari_digital_requests where id=current_setting('test.esic_id')::uuid) is distinct from 'respondido' or (select status from public.manari_ouvidoria_requests where id=current_setting('test.ouv_id')::uuid) is distinct from 'arquivado' then raise exception 'FAIL citizen responses';end if;
end $$;reset role;
set local role anon;set local request.jwt.claims='{}';
do $$declare r jsonb;d jsonb;begin
 r:=public.manari_ouvidoria_submit('denuncia','ATIVACAO TESTE ANONIMO','Relato fictício para testar protocolo anônimo.','educacao',null,true);d:=public.manari_ouvidoria_track(r->>'protocol',r->>'key');
 if d->>'protocol' is distinct from r->>'protocol' then raise exception 'FAIL anonymous track';end if;
 begin perform public.manari_ouvidoria_track(r->>'protocol',repeat('0',64));raise exception 'FAIL incorrect key';exception when insufficient_privilege then null;end;
end $$;reset role;
rollback;
select 'PASS: autorização por canal, resposta e consulta anônima' as result;
