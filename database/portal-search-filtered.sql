-- Busca pública: somente registros publicados e campos de consulta revisados.
-- Não indexa cadastros privados, protocolos, dados de pacientes ou credenciais.
CREATE OR REPLACE FUNCTION public.portal_global_search_filtered(p_query text, p_offset integer DEFAULT 0, p_limit integer DEFAULT 25, p_module text DEFAULT NULL, p_year text DEFAULT NULL, p_department text DEFAULT NULL)
RETURNS TABLE(record_id uuid, module text, module_title text, title text, reference_year text, published_at timestamptz, total bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
WITH input AS (
  SELECT translate(lower(trim(coalesce(p_query,''))),
    'áàâãäéèêëíìîïóòôõöúùûüçñ','aaaaaeeeeiiiiooooouuuucn') AS q
  WHERE length(trim(coalesce(p_query,''))) BETWEEN 2 AND 120
    AND coalesce(p_query,'') !~ '(@|[0-9]{3}[. -]?[0-9]{3}[. -]?[0-9]{3}[-. ]?[0-9]{2})'
), tokens AS (
  SELECT q, regexp_split_to_array(trim(regexp_replace(q,'[^[:alnum:]]+',' ','g')),' +') AS words FROM input
), candidates AS (
  SELECT r.id, r.module, s.title AS module_title, r.title, r.published_at,
    coalesce(nullif(r.data->>'exercise',''),nullif(r.data->>'exercicio',''),
       substring(r.data->>'date' from '^([0-9]{4})'),substring(r.data->>'reference_date' from '^([0-9]{4})'),substring(r.title from '/([0-9]{4})'),'') AS yr,
    translate(lower(regexp_replace(regexp_replace(regexp_replace(
      concat_ws(' ',r.title,r.summary,(
        SELECT string_agg(v.value,' ') FROM jsonb_each_text(r.data) v
        WHERE v.key IN (
          'number','contract_number','process_number','commitment','supplier','author','manager','officer',
          'name','beneficiary','contractor','employer','activity','appointment','purpose','destination','department','competence','employment_type','position','unit','unidade_gestora','agency','object','historico','description','ementa',
          'exercise','exercicio','reference_date','data_referencia','date','approval_date','opening_date',
          'start_date','end_date','period','law_number','service_name','legal_basis','modality','type',
          'status_detail','program','function','subfunction','funcao','subfuncao','economic_category',
          'elemento_despesa','natureza_despesa','funding_source','stage','tipo_empenho','tipo_credor',
          'category','categoria','species','especie','description','origin','origem','natureza',
          'codigo','conta','demonstrativo','instrument','direction','transfer_type','partner','decision',
          'composition','competencies','topic','dataset','question','answer','requirements','steps',
          'professionals','specialties','amount','forecast','valor','valor_empenhado','valor_liquidado',
          'valor_pago','documents','amendments','estimated_value','homologated_value','total_budget'
        )
        AND jsonb_typeof(r.data->v.key) IN ('string','number')
      )), 'https?://[^[:space:]]+',' ','gi'),
      '[[:alnum:]._%+-]+@[[:alnum:].-]+[.][[:alpha:]]+',' ','gi'),
      '[0-9]{3}[. -]?[0-9]{3}[. -]?[0-9]{3}[-. ]?[0-9]{2}',' ','g')),
      'áàâãäéèêëíìîïóòôõöúùûüçñ','aaaaaeeeeiiiiooooouuuucn') AS hay
  FROM public.portal_records r JOIN public.portal_module_schemas s ON s.module=r.module AND s.active
  WHERE r.status='published' AND (p_module IS NULL OR s.module=p_module) AND (p_department IS NULL OR s.department_code=p_department) AND r.module IN (
    'atas_srp','balanco_anual','carta_servicos','concursos_selecoes','conselho_fundeb','conselho_saude',
    'contratos','convenios','dados_abertos','decretos','despesas','despesas_por_funcao',
    'dispensas_inexigibilidades','emendas','estrutura','julgamento_contas','ldo','leis','lgpd',
    'licitacoes','loa','ouvidoria_atendimento','perguntas_frequentes','portarias','ppa','prestacao_contas',
    'receitas','receitas_natureza','rgf','rreo','sancionados','saude_planos','saude_servicos','sic_atendimento',
    'tabela_remuneratoria','transferencias','servidores_remuneracoes','folha_pagamento','diarias',
    'obras_publicas','fiscais_contratos','plano_contratacoes','auditorias','terceirizados',
    'educacao_planos','projetos_incentivados','conselho_assistencia','planejamento_estrategico',
    'tabela_diarias','obras_paralisadas','ordem_pagamentos','lai_normas','relatorio_gestao'
  )
), matches AS (
  SELECT c.*, CASE WHEN strpos(c.hay,t.q)>0 THEN 2 ELSE 1 END AS score
  FROM candidates c CROSS JOIN tokens t
  WHERE (p_year IS NULL OR c.yr=p_year) AND cardinality(t.words) BETWEEN 1 AND 12 AND EXISTS (SELECT 1 FROM unnest(t.words) w WHERE length(w)>=2)
    AND NOT EXISTS (SELECT 1 FROM unnest(t.words) w WHERE w<>'' AND strpos(c.hay,w)=0)
)
SELECT id, matches.module, matches.module_title,
  left(regexp_replace(regexp_replace(coalesce(matches.title,'Registro público'),
   '[[:alnum:]._%+-]+@[[:alnum:].-]+[.][[:alpha:]]+','[oculto]','gi'),
   '[0-9]{3}[. -]?[0-9]{3}[. -]?[0-9]{3}[-. ]?[0-9]{2}','[oculto]','g'),350),
  CASE WHEN yr ~ '^[0-9]{4}$' THEN yr ELSE '' END, matches.published_at,
  count(*) OVER ()
FROM matches ORDER BY score DESC, published_at DESC NULLS LAST, id
LIMIT least(greatest(coalesce(p_limit,25),1),50) OFFSET least(greatest(coalesce(p_offset,0),0),50000);
$$;
REVOKE EXECUTE ON FUNCTION public.portal_global_search_filtered(text,integer,integer,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.portal_global_search_filtered(text,integer,integer,text,text,text) TO anon, authenticated;
