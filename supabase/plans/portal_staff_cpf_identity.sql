-- RASCUNHO: executar apenas em homologação após revisão das dependências.
-- O CPF não será exposto em portal_staff_members nem em URLs, e não será senha.
-- O serviço autenticado calcula HMAC-SHA256 com segredo dedicado mantido no servidor.
-- Esta tabela não ativa contas nem modifica políticas existentes.
begin;
create table public.portal_staff_cpf_identity (
  user_id uuid primary key references auth.users(id) on delete cascade,
  cpf_digest bytea not null unique check (octet_length(cpf_digest) = 32),
  key_version smallint not null default 1 check (key_version > 0),
  created_at timestamptz not null default now()
);
alter table public.portal_staff_cpf_identity enable row level security;
revoke all on table public.portal_staff_cpf_identity from public, anon, authenticated;
grant select, insert, update, delete on table public.portal_staff_cpf_identity to service_role;
commit;
