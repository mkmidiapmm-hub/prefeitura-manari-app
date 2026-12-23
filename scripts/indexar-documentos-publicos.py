#!/usr/bin/env python3
"""Prepara candidatos locais para revisão; NÃO publica nem envia texto ao banco.
Requer PyMuPDF, Tesseract com idioma por para páginas digitalizadas.
Entrada: manifesto JSON de registros publicados (id, module, file_url, updated_at).
Saída: JSON local com resultado por página, SHA-256 e alertas; revisar antes de indexar.
"""
import argparse, concurrent.futures, hashlib, json, pathlib, re, subprocess, tempfile, unicodedata, urllib.request, urllib.parse, uuid
import fitz

HOST='dxvqiiawthxwkypvsxci.supabase.co'
MODULES={'leis','decretos','rreo','rgf','ldo','loa','ppa','tabela_remuneratoria','julgamento_contas','prestacao_contas'}
MAX_BYTES=30*1024*1024
# Triagem conservadora: páginas com possíveis dados de identificação/sensíveis ficam fora.
RISK=re.compile(r'\b(?:cpf|rg|pis|pasep|nis|niss|nit|cnh|ctps|sus|cns|paciente|prontu[aá]rio|diagn[oó]stico|laudo\s+m[eé]dico|doen[cç]a|tratamento\s+m[eé]dico|conta\s+(?:banc[aá]ria|corrente|poupan[cç]a)|ag[eê]ncia\s+banc[aá]ria|dados\s+banc[aá]rios|resid[eê]ncia\s+de|residente\s+(?:e\s+domiciliad[oa]|na|no)|endere[cç]o\s+residencial|matr[ií]cula\s+(?:funcional|individual)|nascimento\s+em|data\s+de\s+nascimento|telefone\s+pessoal|whatsapp|senha|token|chave\s+pix|processo\s+disciplinar|menor\s+de\s+idade)\b|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?<!\d)\d{3}[. -]?\d{3}[. -]?\d{3}[-. ]?\d{2}(?!\d)|\(\d{2}\)\s*\d{4,5}[- ]?\d{4}',re.I)
def valid_source(rec):
    u=urllib.parse.urlsplit(rec['file_url'])
    return rec.get('module') in MODULES and u.scheme=='https' and u.netloc==HOST and u.path.startswith('/storage/v1/object/public/portal-documentos/') and u.path.lower().endswith('.pdf') and not u.query and not u.fragment
def inspect_page(text):
    text=unicodedata.normalize('NFC',text).replace('\x00',' ')
    text=re.sub(r'[\t\r\n ]+',' ',text).strip()
    risks=sorted(set(m.group(0).lower() for m in RISK.finditer(text)))
    if len(text)<60: return text,'insuficiente',len(risks)
    return text,'reter' if risks else 'revisar',len(risks)
def process(rec, args):
    out={**rec,'pages':[]}
    try:
        if not valid_source(rec): raise ValueError('URL fora da origem autorizada')
        req=urllib.request.Request(rec['file_url'],headers={'User-Agent':'Manari-document-review/1.0'})
        with urllib.request.urlopen(req,timeout=30) as response:
            if response.geturl()!=rec['file_url']: raise ValueError('redirecionamento inesperado')
            data=response.read(MAX_BYTES+1)
        if len(data)>MAX_BYTES or not data.startswith(b'%PDF'): raise ValueError('arquivo inválido ou excede limite')
        out['sha256']=hashlib.sha256(data).hexdigest()
        doc=fitz.open(stream=data,filetype='pdf')
        out['page_count']=len(doc)
        start=args.start_page
        end=min(args.end_page if args.end_page is not None else len(doc),len(doc))
        if not 1<=start<=end: raise ValueError('intervalo de páginas fora do documento')
        if end-start+1>args.max_pages: raise ValueError('intervalo excede limite do lote')
        out['review_range']=[start,end]
        for i in range(start-1,end):
            page=doc[i]
            text=page.get_text()
            method='text'
            # OCR apenas quando a camada textual é ausente; nunca aprovar automaticamente.
            if len(re.sub(r'\W','',text))<45 and args.ocr:
                with tempfile.TemporaryDirectory() as t:
                    img=pathlib.Path(t)/'page.png';page.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).save(img)
                    cmd=['tesseract',str(img),'stdout','-l','por','--psm','6']
                    if args.tessdata: cmd+=['--tessdata-dir',args.tessdata]
                    try:
                        ret=subprocess.run(cmd,capture_output=True,text=True,timeout=75,check=True);text=ret.stdout;method='ocr'
                    except (subprocess.SubprocessError,OSError): method='ocr-falhou'
            text,status,risk_count=inspect_page(text)
            out['pages'].append({'page':i+1,'method':method,'status':status,'risk_count':risk_count,'text':text})
        doc.close()
    except Exception as e:
        out['error']=str(e)
    return out
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('manifest');parser.add_argument('output');parser.add_argument('--modules',nargs='+',default=['leis','rreo','rgf'])
    parser.add_argument('--max-pages',type=int,default=60);parser.add_argument('--ocr',action='store_true');parser.add_argument('--tessdata')
    parser.add_argument('--start-page',type=int,default=1,help='Primeira página (numeração original, a partir de 1)')
    parser.add_argument('--end-page',type=int,help='Última página inclusiva, para revisão em lotes')
    parser.add_argument('--workers',type=int,default=4);parser.add_argument('--limit',type=int,default=200)
    args=parser.parse_args()
    if args.start_page<1 or args.max_pages<1 or (args.end_page is not None and args.end_page<args.start_page):
        parser.error('intervalo de páginas inválido')
    records=[r for r in json.load(open(args.manifest)) if r['module'] in args.modules][:args.limit]
    output=pathlib.Path(args.output);output.mkdir(parents=True,exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=min(max(args.workers,1),6)) as pool:
        jobs={pool.submit(process,r,args):r for r in records}
        for f in concurrent.futures.as_completed(jobs):
            row=f.result();id=str(uuid.UUID(row['id']))
            key=id+'-'+hashlib.sha256(row['file_url'].encode()).hexdigest()[:16] if row.get('source_label') else id
            if row.get('source_key',key)!=key:raise ValueError('Chave de origem inválida')
            (output/(key+'.json')).write_text(json.dumps(row,ensure_ascii=False),encoding='utf-8')
            print(row['module'],row['title'],row.get('page_count',0),'páginas',sum(p['status']=='revisar' for p in row['pages']),'candidatas', 'ERRO' if row.get('error') else '',flush=True)
if __name__=='__main__': main()
