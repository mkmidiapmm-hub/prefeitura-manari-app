-- Mantém image_url como capa para clientes existentes.
alter table public.app_news add column if not exists image_urls text[] not null default '{}'::text[];
