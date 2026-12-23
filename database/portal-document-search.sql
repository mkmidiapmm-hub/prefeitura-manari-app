-- Somente páginas de documentos públicos próprios que passaram por revisão.
-- O texto bruto permanece fora do banco e do repositório; apenas o vetor lexical é persistido.
CREATE TABLE IF NOT EXISTS public.portal_document_search_pages (
  record_id uuid NOT NULL REFERENCES public.portal_records(id) ON DELETE CASCADE,
  page_number integer NOT NULL CHECK (page_number BETWEEN 1 AND 2000),
  source_url text NOT NULL CHECK (source_url LIKE 'https://dxvqiiawthxwkypvsxci.supabase.co/storage/v1/object/public/portal-documentos/%' AND source_url ~* '[.]pdf$'),
  source_label text CHECK (source_label IS NULL OR length(source_label) BETWEEN 1 AND 240),
  record_updated_at timestamptz NOT NULL,
  source_sha256 text NOT NULL CHECK (source_sha256 ~ '^[0-9a-f]{64}$'),
  method text NOT NULL CHECK (method IN ('text','ocr')),
  reviewed_at timestamptz NOT NULL,
  search_vector tsvector NOT NULL,
  PRIMARY KEY (record_id,source_url,page_number)
);
ALTER TABLE public.portal_document_search_pages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.portal_document_search_pages FROM PUBLIC, anon, authenticated;
GRANT SELECT (record_id,page_number,source_url,source_label,record_updated_at,method,search_vector) ON public.portal_document_search_pages TO anon, authenticated;
CREATE INDEX IF NOT EXISTS portal_document_search_vector_idx ON public.portal_document_search_pages USING gin(search_vector);
CREATE POLICY portal_document_search_public_read ON public.portal_document_search_pages FOR SELECT TO anon, authenticated
USING (EXISTS (
  SELECT 1 FROM public.portal_records r JOIN public.portal_module_schemas s ON s.module=r.module AND s.active
  WHERE r.id=portal_document_search_pages.record_id AND r.status='published' AND ((portal_document_search_pages.source_label IS NULL AND r.file_url=portal_document_search_pages.source_url)
      OR (r.module='prestacao_contas' AND portal_document_search_pages.source_label IS NOT NULL AND EXISTS (
        SELECT 1 FROM regexp_split_to_table(coalesce(r.data->>'documents',''),E'\n') AS lines(line)
        WHERE btrim(lines.line,E' \t\r')=portal_document_search_pages.source_label||' — '||portal_document_search_pages.source_url
      ))) AND r.updated_at=portal_document_search_pages.record_updated_at
    AND r.module IN ('leis','decretos','portarias','rgf','rreo','ldo','loa','ppa','tabela_remuneratoria','julgamento_contas','prestacao_contas','licitacoes','contratos','dispensas_inexigibilidades','atas_srp','emendas','convenios')
));
CREATE OR REPLACE FUNCTION public.portal_search_document_pages(
 p_query text, p_offset integer DEFAULT 0, p_limit integer DEFAULT 25,
 p_module text DEFAULT NULL, p_year text DEFAULT NULL, p_department text DEFAULT NULL
)
RETURNS TABLE(record_id uuid,module text,module_title text,title text,reference_year text,source_url text,page_number integer,matched_pages bigint,method text,total bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=''
AS $$
WITH validated AS (
 SELECT translate(lower(trim(p_query)),'áàâãäéèêëíìîïóòôõöúùûüçñ','aaaaaeeeeiiiiooooouuuucn') AS normalized
 WHERE length(trim(coalesce(p_query,''))) BETWEEN 2 AND 120
 AND p_query !~ '(@|[0-9]{3}[. -]?[0-9]{3}[. -]?[0-9]{3}[-. ]?[0-9]{2})'
), input AS (
 SELECT plainto_tsquery('simple',normalized) AS exact_q,
 to_tsquery('simple',(
   SELECT string_agg(quote_literal(w)||CASE WHEN length(w)>=4 AND w !~ '^[0-9]+$' THEN ':*' ELSE '' END,' & ')
   FROM regexp_split_to_table(normalized,'[^[:alnum:]]+') w WHERE w<>''
 )) AS q
 FROM validated
), matches AS (
 SELECT d.record_id,r.module,s.title AS module_title,CASE WHEN d.source_label IS NULL THEN r.title ELSE coalesce(r.title,'Prestação de Contas')||' — '||d.source_label END AS title,
 coalesce(nullif(r.data->>'exercise',''),nullif(r.data->>'exercicio',''),substring(r.data->>'date' from '^([0-9]{4})'),substring(r.data->>'reference_date' from '^([0-9]{4})'),substring(r.title from '/([0-9]{4})'),'') AS yr,
 d.source_url,d.page_number,d.method,ts_rank(d.search_vector,i.q)+CASE WHEN d.search_vector @@ i.exact_q THEN 1 ELSE 0 END AS rank
 FROM input i JOIN public.portal_document_search_pages d ON d.search_vector @@ i.q
 JOIN public.portal_records r ON r.id=d.record_id AND r.status='published' AND ((d.source_label IS NULL AND r.file_url=d.source_url)
      OR (r.module='prestacao_contas' AND d.source_label IS NOT NULL AND EXISTS (
        SELECT 1 FROM regexp_split_to_table(coalesce(r.data->>'documents',''),E'\n') AS lines(line)
        WHERE btrim(lines.line,E' \t\r')=d.source_label||' — '||d.source_url
      ))) AND r.updated_at=d.record_updated_at
 JOIN public.portal_module_schemas s ON s.module=r.module AND s.active
 WHERE numnode(i.q) BETWEEN 1 AND 24
 AND (p_module IS NULL OR r.module=p_module) AND (p_department IS NULL OR s.department_code=p_department)
), ranked AS (
 SELECT m.*, count(*) OVER(PARTITION BY m.record_id,m.source_url) AS matched_pages,
 row_number() OVER(PARTITION BY m.record_id,m.source_url ORDER BY m.rank DESC,m.page_number) AS rownum
 FROM matches m WHERE p_year IS NULL OR m.yr=p_year
)
SELECT ranked.record_id,ranked.module,ranked.module_title,
 left(regexp_replace(regexp_replace(coalesce(ranked.title,'Documento público'),'[[:alnum:]._%+-]+@[[:alnum:].-]+[.][[:alpha:]]+','[oculto]','gi'),'[0-9]{3}[. -]?[0-9]{3}[. -]?[0-9]{3}[-. ]?[0-9]{2}','[oculto]','g'),350),
 CASE WHEN ranked.yr ~ '^[0-9]{4}$' THEN ranked.yr ELSE '' END,
 ranked.source_url,ranked.page_number,ranked.matched_pages,ranked.method,count(*) OVER()
 FROM ranked WHERE rownum=1 ORDER BY rank DESC,record_id,ranked.source_url
 LIMIT least(greatest(coalesce(p_limit,25),1),50) OFFSET least(greatest(coalesce(p_offset,0),0),50000);
$$;
REVOKE EXECUTE ON FUNCTION public.portal_search_document_pages(text,integer,integer,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.portal_search_document_pages(text,integer,integer,text,text,text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.portal_document_search_coverage()
RETURNS TABLE(documents bigint,pages bigint,ocr_pages bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path=''
AS $$ SELECT count(DISTINCT (record_id,source_url)),count(*),count(*) FILTER (WHERE method='ocr')
 FROM public.portal_document_search_pages; $$;
REVOKE EXECUTE ON FUNCTION public.portal_document_search_coverage() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.portal_document_search_coverage() TO anon, authenticated;
