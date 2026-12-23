#!/usr/bin/env python3
"""Gera lotes SQL SOMENTE a partir de páginas explicitamente aprovadas.
O manifesto contém id, SHA-256 e páginas aprovadas; jamais inclua texto bruto no Git.
Para publicar, um operador autorizado revisa e executa os lotes após confirmar a origem.
"""
import argparse,hashlib,json,pathlib,re,unicodedata,uuid,datetime
from urllib.parse import urlsplit

HOST='dxvqiiawthxwkypvsxci.supabase.co'
def literal(s): return "'"+str(s).replace("'","''")+"'"
def lexical(text):
    # Sem transcrever CPF, CNPJ, telefones, valores ou outros sequenciais.
    # Preserva palavras em português e anos; a pesquisa de números exatos continua nos registros.
    norm=''.join(c for c in unicodedata.normalize('NFD',text.lower()) if not unicodedata.combining(c))
    norm=re.sub(r'https?://\S+|www\.\S+|[\w.+-]+@[\w.-]+',' ',norm)
    words=re.findall(r'\b(?:[a-z]{2,60}|(?:19|20)\d{2})\b',norm)
    return ' '.join(sorted(set(words)))
def main():
    p=argparse.ArgumentParser();p.add_argument('reviews');p.add_argument('approvals');p.add_argument('output');p.add_argument('--batch-size',type=int,default=80);a=p.parse_args()
    reviews=pathlib.Path(a.reviews);output=pathlib.Path(a.output);output.mkdir(parents=True,exist_ok=True)
    manifest=json.loads(pathlib.Path(a.approvals).read_text(encoding='utf-8'));rows=[]
    for entry in manifest['documents']:
        id=str(uuid.UUID(entry['id']))
        source=entry.get('source_url')
        key=id+'-'+hashlib.sha256(source.encode()).hexdigest()[:16] if source else id
        x=json.loads((reviews/(key+'.json')).read_text(encoding='utf-8'))
        if entry.get('omit_after_total') and not entry.get('omit_contabilis_footer'):raise ValueError('Omissão de assinatura requer rodapé Contabilis')
        label=x.get('source_label')
        if label is not None:
            if source!=x['file_url'] or not 1<=len(label)<=240 or x['module']!='prestacao_contas' or entry.get('source_label')!=label:raise ValueError('Anexo não aprovado')
        elif source:raise ValueError('Origem não corresponde a anexo')
        if x['id']!=id or x['sha256']!=entry['sha256'] or not re.fullmatch(r'[0-9a-f]{64}',x['sha256']):raise ValueError('Documento alterado')
        u=urlsplit(x['file_url'])
        if u.scheme!='https' or u.netloc!=HOST or not u.path.startswith('/storage/v1/object/public/portal-documentos/') or not u.path.lower().endswith('.pdf') or u.query or u.fragment:raise ValueError('Origem inválida')
        datetime.datetime.fromisoformat(x['updated_at'].replace('Z','+00:00'))
        pages={int(z['page']):z for z in x['pages']}
        if len(entry['pages'])!=len(set(entry['pages'])):raise ValueError('Página repetida')
        for n in entry['pages']:
            z=pages[int(n)]
            body=z['text']
            if entry.get('omit_etce_footer'):
                # Somente rodapé eletrônico identificado durante a revisão desta página.
                footer=re.search(r'\bAssinado por:.*?https://etce[.]tce[.]pe[.]gov[.]br/epp/validaDoc[.]seam.*$',body,re.I|re.S)
                if not footer or footer.start()<60:raise ValueError('Rodapé eletrônico não identificado')
                body=body[:footer.start()]
            if entry.get('omit_contabilis_footer'):
                footer=re.search(r'\bContabilis - Desenvolvido por 3Tecnos Tecnologia.*$',body,re.I|re.S)
                if not footer or footer.start()<60:raise ValueError('Rodapé Contabilis não identificado')
                body=body[:footer.start()]
                if entry.get('omit_after_total'):
                    # Somente tabela agregada com três totais, seguida de bloco de assinaturas.
                    total=re.search(r'Total da Despesa:\s*(?:-?[\d.]+,\d{2}\s+){2}-?[\d.]+,\d{2}\b',body,re.I)
                    if not total or not re.search(r'\b(?:CONTADOR|PREFEITO|SECRETARI[OA])\b',body[total.end():],re.I):raise ValueError('Total e bloco de assinatura não identificados')
                    body=body[:total.end()]
            if z['status']!='revisar' or z['method'] not in ('text','ocr') or not lexical(body):raise ValueError('Página sem condições de indexação')
            rows.append('('+','.join([literal(id)+'::uuid',str(n),literal(x['file_url']),literal(x['updated_at'])+'::timestamptz',literal(x['sha256']),literal(z['method']),literal(lexical(body)),literal(label) if label else 'NULL::text'])+')')
    for i in range(0,len(rows),a.batch_size):
        values=',\n'.join(rows[i:i+a.batch_size])
        sql="""INSERT INTO public.portal_document_search_pages(record_id,page_number,source_url,record_updated_at,source_sha256,method,reviewed_at,search_vector,source_label)
SELECT v.id,v.page,v.url,v.updated,v.sha,v.method,now(),to_tsvector('simple',v.terms),v.label
FROM (VALUES
"""+values+"""
) v(id,page,url,updated,sha,method,terms,label)
JOIN public.portal_records r ON r.id=v.id AND r.status='published' AND r.updated_at=v.updated
AND ((v.label IS NULL AND r.file_url=v.url) OR
 (r.module='prestacao_contas' AND v.label IS NOT NULL AND EXISTS (
 SELECT 1 FROM regexp_split_to_table(coalesce(r.data->>'documents',''),E'\\n') AS lines(line)
 WHERE btrim(lines.line,E' \\t\\r')=v.label||' — '||v.url)))
ON CONFLICT(record_id,source_url,page_number) DO UPDATE SET source_label=excluded.source_label,record_updated_at=excluded.record_updated_at,source_sha256=excluded.source_sha256,method=excluded.method,reviewed_at=excluded.reviewed_at,search_vector=excluded.search_vector;"""
        (output/f'batch-{i//a.batch_size+1:03d}.sql').write_text(sql)
    print('Documentos aprovados:',len(manifest['documents']),'páginas:',len(rows))
if __name__=='__main__':main()
