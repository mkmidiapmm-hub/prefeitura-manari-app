-- PROPOSTA NÃO APLICADA. Executar somente após aprovação e revisão em ambiente de testes.
begin;
-- Somente dados públicos de verificação, separados das notas privadas PNTP.
create table if not exists public.portal_pntp_source_metadata(
 criterion_id text primary key references public.portal_pntp_criteria(id),
 source_updated_on date,
 available_years integer[] not null default '{}',
 filter_help text not null default '' check(char_length(filter_help)<=500),
 export_help text not null default '' check(char_length(export_help)<=500),
 verified_on date not null default current_date,
 content_status text not null default 'unknown' check(content_status in ('unknown','available','empty')),
 check(source_updated_on is null or source_updated_on<=current_date),
 check(verified_on<=current_date),
 check(cardinality(available_years)<=100),
 check(1900<=all(available_years) and 2100>=all(available_years))
);
alter table public.portal_pntp_source_metadata enable row level security;
revoke all on public.portal_pntp_source_metadata from anon,authenticated;
grant select on public.portal_pntp_source_metadata to anon,authenticated;
grant insert,update on public.portal_pntp_source_metadata to authenticated;
drop policy if exists auditor_metadata_read on public.portal_pntp_source_metadata;
create policy auditor_metadata_read on public.portal_pntp_source_metadata for select to anon,authenticated using(true);
drop policy if exists auditor_metadata_insert on public.portal_pntp_source_metadata;
create policy auditor_metadata_insert on public.portal_pntp_source_metadata for insert to authenticated with check(portal_private.can_review_criterion(criterion_id,true));
drop policy if exists auditor_metadata_update on public.portal_pntp_source_metadata;
create policy auditor_metadata_update on public.portal_pntp_source_metadata for update to authenticated using(portal_private.can_review_criterion(criterion_id,true)) with check(portal_private.can_review_criterion(criterion_id,true));
create table if not exists public.portal_pntp_link_checks(
 criterion_id text primary key references public.portal_pntp_criteria(id),
 checked_at timestamptz not null,
 link_status text not null check(link_status in ('ok','broken','uncertain')),
 content_status text not null check(content_status in ('available','empty','unknown')),
 record_count integer check(record_count is null or record_count>=0),
 detail text not null default '' check(char_length(detail)<=1000)
);
alter table public.portal_pntp_link_checks enable row level security;
revoke all on public.portal_pntp_link_checks from anon,authenticated;
grant select on public.portal_pntp_link_checks to authenticated;
grant select,insert,update on public.portal_pntp_link_checks to service_role;
drop policy if exists auditor_check_read on public.portal_pntp_link_checks;
create policy auditor_check_read on public.portal_pntp_link_checks for select to authenticated using(portal_private.can_review_criterion(criterion_id));
-- Extend an existing module, preserving every existing field and record.
update public.portal_module_schemas
set fields=fields||'[{"key":"social_url","type":"url","label":"Perfil oficial em rede social (URL HTTPS)","required":false}]'::jsonb
where module='estrutura' and not exists(select 1 from jsonb_array_elements(fields) f where f->>'key'='social_url');
-- Diagnóstico interno: acesso restrito ao escopo de revisão existente.
create table if not exists public.portal_pntp_cycle_observations(
 criterion_id text not null references public.portal_pntp_criteria(id),
 cycle integer not null,
 observation text not null,
 primary key(criterion_id,cycle)
);
alter table public.portal_pntp_cycle_observations enable row level security;
revoke all on public.portal_pntp_cycle_observations from anon,authenticated;
grant select on public.portal_pntp_cycle_observations to authenticated;
drop policy if exists auditor_observation_read on public.portal_pntp_cycle_observations;
create policy auditor_observation_read on public.portal_pntp_cycle_observations for select to authenticated using(portal_private.can_review_criterion(criterion_id));
insert into public.portal_pntp_cycle_observations(criterion_id,cycle,observation) values
('3.1',2026,'Atenção: a série histórica foi apontada como insuficiente na avaliação PNTP 2026 informada pela equipe municipal. Conferir os exercícios exigidos e completar o histórico.'),
('3.2',2026,'Atenção: a série histórica foi apontada como insuficiente na avaliação PNTP 2026 informada pela equipe municipal. Conferir os exercícios exigidos e completar o histórico.'),
('4.1',2026,'Atenção: a série histórica foi apontada como insuficiente na avaliação PNTP 2026 informada pela equipe municipal. Conferir os exercícios exigidos e completar o histórico.'),
('4.2',2026,'Atenção: a série histórica foi apontada como insuficiente na avaliação PNTP 2026 informada pela equipe municipal. Conferir os exercícios exigidos e completar o histórico.'),
('4.3',2026,'Atenção: a série histórica foi apontada como insuficiente na avaliação PNTP 2026 informada pela equipe municipal. Conferir os exercícios exigidos e completar o histórico.'),
('11.5',2026,'Atenção: a série histórica foi apontada como insuficiente na avaliação PNTP 2026 informada pela equipe municipal. Conferir os exercícios exigidos e completar o histórico.'),
('11.6',2026,'Atenção: atualidade e série histórica do RREO foram apontadas como pendentes na avaliação PNTP 2026 informada pela equipe municipal. Conferir os períodos e relatórios exigidos.'),
('11.8',2026,'Atenção: a lei e seus anexos não foram localizados na avaliação PNTP 2026 informada pela equipe municipal. A existência de documentos antigos não substitui a legislação vigente; consultar o acervo e cobrar a publicação da versão vigente.'),
('11.9',2026,'Atenção: a lei e seus anexos não foram localizados na avaliação PNTP 2026 informada pela equipe municipal. A existência de documentos antigos não substitui a legislação vigente; consultar o acervo e cobrar a publicação da versão vigente.'),
('11.10',2026,'Atenção: a lei e seus anexos não foram localizados na avaliação PNTP 2026 informada pela equipe municipal. A existência de documentos antigos não substitui a legislação vigente; consultar o acervo e cobrar a publicação da versão vigente.')
on conflict(criterion_id,cycle) do nothing;
commit;
