#!/usr/bin/env python3
"""Gera lotes SQL SOMENTE a partir de páginas explicitamente aprovadas.
O manifesto contém id, SHA-256 e páginas aprovadas; jamais inclua texto bruto no Git.
Para publicar, um operador autorizado revisa e executa os lotes após confirmar a origem.
"""
import argparse,json,pathlib,re,unicodedata,uuid,datetime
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
    manifest=json.load(open(a.approvals));rows=[]
    for entry in manifest['documents']:
        id=str(uuid.UUID(entry['id']));x=json.load(open(reviews/(id+'.json')))
        if x['id']!=id or x['sha256']!=entry['sha256'] or not re.fullmatch(r'[0-9a-f]{64}',x['sha256']):raise ValueError('Documento alterado')
        u=urlsplit(x['file_url'])
        if u.scheme!='https' or u.netloc!=HOST or not u.path.startswith('/storage/v1/object/public/portal-documentos/') or not u.path.lower().endswith('.pdf') or u.query or u.fragment:raise ValueError('Origem inválida')
        datetime.datetime.fromisoformat(x['updated_at'].replace('Z','+00:00'))
        pages={int(z['page']):z for z in x['pages']}
        if len(entry['pages'])!=len(set(entry['pages'])):raise ValueError('Página repetida')
        for n in entry['pages']:
            z=pages[int(n)]
            if z['status']!='revisar' or z['method'] not in ('text','ocr') or not lexical(z['text']):raise ValueError('Página sem condições de indexação')
            rows.append('('+','.join([literal(id)+'::uuid',str(n),literal(x['file_url']),literal(x['updated_at'])+'::timestamptz',literal(x['sha256']),literal(z['method']),literal(lexical(z['text']))])+')')
    for i in range(0,len(rows),a.batch_size):
        values=',\n'.join(rows[i:i+a.batch_size])
        sql="""INSERT INTO public.portal_document_search_pages(record_id,page_number,source_url,record_updated_at,source_sha256,method,reviewed_at,search_vector)
SELECT v.id,v.page,v.url,v.updated,v.sha,v.method,now(),to_tsvector('simple',v.terms)
FROM (VALUES
"""+values+"""
) v(id,page,url,updated,sha,method,terms)
JOIN public.portal_records r ON r.id=v.id AND r.status='published' AND r.file_url=v.url AND r.updated_at=v.updated
ON CONFLICT(record_id,page_number) DO UPDATE SET source_url=excluded.source_url,record_updated_at=excluded.record_updated_at,source_sha256=excluded.source_sha256,method=excluded.method,reviewed_at=excluded.reviewed_at,search_vector=excluded.search_vector;"""
        (output/f'batch-{i//a.batch_size+1:03d}.sql').write_text(sql)
    print('Documentos aprovados:',len(manifest['documents']),'páginas:',len(rows))
if __name__=='__main__':main()
