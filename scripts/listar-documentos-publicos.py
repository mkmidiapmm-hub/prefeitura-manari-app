#!/usr/bin/env python3
"""Lista PDFs publicados próprios ainda sem índice vigente; não lê arquivos privados."""
import argparse,json,pathlib,re,urllib.request,urllib.parse
ROOT=pathlib.Path(__file__).resolve().parents[1]
MODULES='leis,decretos,portarias,rgf,rreo,ldo,loa,ppa,tabela_remuneratoria,julgamento_contas,prestacao_contas,licitacoes,contratos,dispensas_inexigibilidades,atas_srp,emendas,convenios'
def main():
 p=argparse.ArgumentParser();p.add_argument('output');p.add_argument('--all',action='store_true');p.add_argument('--since');a=p.parse_args()
 cfg=json.loads(re.search(r'window.MANARI_PUBLIC_CONFIG\s*=\s*(\{[^;]+\})', (ROOT/'www/portal-runtime.js').read_text()).group(1))
 def rows(table,params):
  out=[];offset=0
  while True:
   u=cfg['supabaseUrl']+'/rest/v1/'+table+'?'+urllib.parse.urlencode({**params,'limit':'1000','offset':str(offset)})
   req=urllib.request.Request(u,headers={'apikey':cfg['supabaseAnonKey'],'User-Agent':'Manari-document-review/1.0'})
   with urllib.request.urlopen(req,timeout=30) as r:data=json.load(r)
   if not isinstance(data,list):raise ValueError('Resposta inesperada')
   out.extend(data)
   if len(data)<1000:return out
   offset+=1000
 params={'select':'id,module,title,file_url,updated_at','status':'eq.published','module':'in.('+MODULES+')','file_url':'like.https://dxvqiiawthxwkypvsxci.supabase.co/storage/v1/object/public/portal-documentos/*','order':'id.asc'}
 if a.since:params['updated_at']='gte.'+a.since
 docs=[r for r in rows('portal_records',params) if r['file_url'].lower().endswith('.pdf')]
 if not a.all:
  indexed={(r['record_id'],r['source_url'],r['record_updated_at']) for r in rows('portal_document_search_pages',{'select':'record_id,source_url,record_updated_at','order':'record_id.asc,page_number.asc'})}
  docs=[r for r in docs if (r['id'],r['file_url'],r['updated_at']) not in indexed]
 pathlib.Path(a.output).write_text(json.dumps(docs,ensure_ascii=False,indent=2))
 print('Documentos públicos listados:',len(docs))
if __name__=='__main__':main()
