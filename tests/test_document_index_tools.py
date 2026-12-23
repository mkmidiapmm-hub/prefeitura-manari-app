"""Regression tests for document indexing; no network or database writes."""
import argparse, hashlib, importlib.util, io, json, pathlib, sys, tempfile, unittest
from unittest.mock import patch
import fitz

ROOT=pathlib.Path(__file__).resolve().parents[1]
def load(name):
    spec=importlib.util.spec_from_file_location(name, ROOT/'scripts'/f'{name}.py')
    module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module); return module

extract=load('indexar-documentos-publicos')
prepare=load('preparar-indice-documentos')
URL='https://dxvqiiawthxwkypvsxci.supabase.co/storage/v1/object/public/portal-documentos/teste.pdf'
ID='00000000-0000-4000-8000-000000000001'

class TestIndex(unittest.TestCase):
    def test_page_interval_keeps_original_number_and_hash(self):
        with fitz.open() as pdf:
            for n in range(5):
                page=pdf.new_page()
                page.insert_text((30,30),f'Pagina {n+1} Demonstracao contabil agregada em teste sem dados individuais.')
            data=pdf.tobytes()
        class Response(io.BytesIO):
            def geturl(self): return URL
        rec=dict(id=ID,module='loa',title='Teste',file_url=URL)
        args=argparse.Namespace(start_page=2,end_page=3,max_pages=2,ocr=False,tessdata=None)
        with patch.object(extract.urllib.request,'urlopen',side_effect=lambda *a,**k:Response(data)):
            out=extract.process(rec,args)
            self.assertEqual(out['page_count'],5)
            self.assertEqual(out['review_range'],[2,3])
            self.assertEqual([p['page'] for p in out['pages']],[2,3])
            self.assertEqual(out['sha256'],hashlib.sha256(data).hexdigest())
            args.end_page=4
            self.assertIn('excede limite',extract.process(rec,args)['error'])
            args.start_page=6
            self.assertIn('fora do documento',extract.process(rec,args)['error'])

    def test_signature_and_report_footer_excluded_when_approved(self):
        with tempfile.TemporaryDirectory() as base:
            b=pathlib.Path(base); r=b/'reviews';o=b/'out';r.mkdir()
            body=('Demonstrativo da despesa publica por programas de governo. '
                  'Total da Despesa: 100,00 200,00 300,00 '
                  'NOMEFICTICIO CONTADOR Contabilis - Desenvolvido por 3Tecnos Tecnologia '
                  'Chave do Filtro: CHAVEFICTICIA Assinado por: SIGNATARIOFICTICIO '
                  'https://etce.tce.pe.gov.br/epp/validaDoc.seam')
            label='Demonstrativo de teste';key=ID+'-'+hashlib.sha256(URL.encode()).hexdigest()[:16]
            rec=dict(id=ID,module='prestacao_contas',file_url=URL,source_label=label,updated_at='2026-12-22T00:00:00Z',sha256='1'*64,pages=[dict(page=1,method='text',status='revisar',text=body)])
            (r/(key+'.json')).write_text(json.dumps(rec))
            approve=dict(id=ID,source_url=URL,source_label=label,sha256='1'*64,pages=[1],omit_etce_footer=True,omit_contabilis_footer=True,omit_after_total=True)
            m=b/'manifest.json';m.write_text(json.dumps(dict(documents=[approve])))
            with patch.object(sys,'argv',['prepare',str(r),str(m),str(o)]): prepare.main()
            sql=(o/'batch-001.sql').read_text().lower()
            self.assertIn('demonstrativo',sql)
            for forbidden in ('nomeficticio','chaveficticia','signatarioficticio','contador'):
                self.assertNotIn(forbidden,sql)

if __name__=='__main__': unittest.main()
