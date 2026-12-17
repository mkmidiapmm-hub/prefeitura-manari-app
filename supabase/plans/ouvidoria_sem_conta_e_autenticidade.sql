alter table public.manari_ouvidoria_requests drop constraint manari_ouvidoria_requests_check;
alter table public.manari_ouvidoria_requests add constraint manari_ouvidoria_requests_check check((is_anonymous and citizen_id is null) or (not is_anonymous and citizen_id is not null));
create or replace function public.manari_ouvidoria_submit(p_kind text,p_subject text,p_description text,p_department text default null,p_other text default null,p_anonymous boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.manari_ouvidoria_requests%rowtype;k text;begin
 if p_anonymous is null or (not p_anonymous and auth.uid() is null) then raise exception 'Entre na sua conta ou escolha enviar sem identificação.' using errcode='42501';end if;
 if p_kind is null or p_kind not in ('reclamacao','denuncia','solicitacao','sugestao','elogio') then raise exception 'Tipo inválido' using errcode='22023';end if;
 if p_department is not null and not exists(select 1 from public.portal_departments where code=p_department and active) then raise exception 'Secretaria indisponível' using errcode='22023';end if;
 if char_length(btrim(coalesce(p_subject,''))) not between 5 and 200 or char_length(btrim(coalesce(p_description,''))) not between 10 and 10000 then raise exception 'Informe assunto de 5 a 200 caracteres e relato de 10 a 10000 caracteres.' using errcode='22023';end if;
 if p_department is null and char_length(btrim(coalesce(p_other,''))) not between 5 and 500 then raise exception 'Explique qual é o assunto em Outros.' using errcode='22023';end if;
 perform manari_ouvidoria_private.rate_limit('envio',30);
 insert into public.manari_ouvidoria_requests(citizen_id,is_anonymous,kind,subject,description,department_code,other_department) values(case when p_anonymous then null else auth.uid() end,p_anonymous,p_kind,btrim(p_subject),btrim(p_description),p_department,case when p_department is null then btrim(p_other) else null end) returning * into r;
 if p_anonymous then k:=encode(extensions.gen_random_bytes(32),'hex');insert into manari_ouvidoria_private.receipts values(r.id,extensions.digest(k,'sha256'));end if;
 insert into public.manari_ouvidoria_events(request_id,event,details) values(r.id,'recebido','Manifestação registrada.');
 return jsonb_build_object('protocol',r.protocol,'key',k,'anonymous',p_anonymous);
end $$;
create table portal_private.autenticidade(code text primary key check(code ~ '^[A-F0-9]{16}$'),record_id uuid not null,content_hash bytea not null,snapshot jsonb not null,issued_at timestamptz not null default now(),unique(record_id,content_hash));
alter table portal_private.autenticidade enable row level security;
revoke all on portal_private.autenticidade from public,anon,authenticated;
create function portal_private.autenticidade_retrato(p_record uuid) returns jsonb language sql stable security definer set search_path='' as $$select jsonb_build_object('module',r.module,'title',r.title,'number',r.data->>'number','date',r.data->>'date','ementa',r.data->>'ementa','file_url',r.file_url) from public.portal_records r where r.id=p_record and r.status='published' and r.module in ('leis','decretos','portarias')$$;
revoke all on function portal_private.autenticidade_retrato(uuid) from public,anon,authenticated;
create function public.manari_autenticidade_emitir(p_record uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s jsonb;h bytea;c text;t timestamptz;begin
 s:=portal_private.autenticidade_retrato(p_record);
 if s is null then raise exception 'Ato não encontrado.' using errcode='P0002';end if;
 h:=extensions.digest(s::text,'sha256');
 insert into portal_private.autenticidade(code,record_id,content_hash,snapshot) values(upper(encode(extensions.gen_random_bytes(8),'hex')),p_record,h,s) on conflict(record_id,content_hash) do nothing;
 select a.code,a.issued_at into c,t from portal_private.autenticidade a where a.record_id=p_record and a.content_hash=h;
 return jsonb_build_object('code',c,'issued_at',t);
end $$;
create function public.manari_autenticidade_verificar(p_code text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a portal_private.autenticidade%rowtype;s jsonb;k text;begin
 k:=upper(regexp_replace(left(coalesce(p_code,''),40),'[^0-9A-Fa-f]','','g'));
 select * into a from portal_private.autenticidade where code=k;
 if not found then return jsonb_build_object('status','nao_encontrado');end if;
 s:=portal_private.autenticidade_retrato(a.record_id);
 if s is null then return jsonb_build_object('status','retirado','issued_at',a.issued_at);end if;
 return jsonb_build_object('status',case when extensions.digest(s::text,'sha256')=a.content_hash then 'valido' else 'alterado' end,'issued_at',a.issued_at,'record_id',a.record_id,'document',a.snapshot);
end $$;
revoke all on function public.manari_autenticidade_emitir(uuid) from public;
revoke all on function public.manari_autenticidade_verificar(text) from public;
grant execute on function public.manari_autenticidade_emitir(uuid) to anon,authenticated;
grant execute on function public.manari_autenticidade_verificar(text) to anon,authenticated;
notify pgrst,'reload schema';
