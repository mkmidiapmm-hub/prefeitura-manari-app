-- Apenas o módulo de Prestação de Contas. Os registros e seus arquivos são preservados.
update public.portal_module_schemas
set fields = fields || '[{"key":"documents","label":"Anexos complementares","type":"textarea","required":false}]'::jsonb,
    updated_at = now()
where module = 'prestacao_contas'
  and not exists (select 1 from jsonb_array_elements(fields) f where f->>'key' = 'documents');
