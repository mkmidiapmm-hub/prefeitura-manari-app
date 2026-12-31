const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom');
const file=p=>fs.readFileSync(p,'utf8');
const root='www/transparencia/';
const wait=()=>new Promise(r=>setImmediate(r));
const uuid='4494bc5a-3e10-44b2-b228-f903884d2561';
function setup(fetch){
 const dom=new JSDOM(file(root+'index.html'),{url:'https://www.manari.pe.gov.br/transparencia/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window;w.MANARI_PUBLIC_CONFIG={supabaseUrl:'https://example.test',supabaseAnonKey:'public-key'};w.fetch=fetch;
 w.eval(file(root+'busca-publica-20261222.js'));return dom;
}
test('busca consulta RPC pública por POST, pagina e abre registro específico',async()=>{
 const calls=[],row={record_id:uuid,module:'contratos',module_title:'Contratos',title:'Contrato de teste',reference_year:'2026',total:26};
 const dom=setup(async(url,opts)=>{if(!String(url).endsWith('/portal_global_search'))return {ok:true,json:async()=>[]};calls.push([url,opts]);return {ok:true,json:async()=>Array.from({length:JSON.parse(opts.body).p_offset?1:25},()=>row)};});
 const w=dom.window,d=w.document;w.ManariGlobalSearch.search('Nome de teste');await wait();
 assert.equal(calls.length,1);assert.equal(calls[0][1].method,'POST');assert.equal(JSON.parse(calls[0][1].body).p_query,'Nome de teste');
 assert.equal(d.querySelectorAll('.global-search-item').length,25);
 assert.match(d.querySelector('.global-search-item a').href,new RegExp('modulo=contratos&registro='+uuid));
 assert.equal(d.getElementById('global-search-more').hidden,false);d.getElementById('global-search-more').click();await wait();
 assert.equal(JSON.parse(calls[1][1].body).p_offset,25);assert.equal(d.querySelectorAll('.global-search-item').length,26);
 assert.equal(d.getElementById('global-search-more').hidden,true);w.ManariGlobalSearch.clear();assert.equal(d.getElementById('global-search-results').hidden,true);w.close();
});
test('erro não se confunde com ausência; busca não envia CPF ou e-mail',async()=>{
 let n=0;const dom=setup(async(url)=>{if(String(url).endsWith('/portal_global_search'))n++;return {ok:false};});const w=dom.window,d=w.document;
 w.ManariGlobalSearch.search('123.456.789-00');await wait();assert.equal(n,0);
 w.ManariGlobalSearch.search('teste@example.test');await wait();assert.equal(n,0);
 w.ManariGlobalSearch.search('Contrato');await wait();assert.equal(n,1);assert.match(d.getElementById('global-search-status').textContent,/Não foi possível/);w.close();
});
test('resposta tardia não aparece depois de limpar ou trocar pesquisa',async()=>{
 let finish;const dom=setup(url=>String(url).endsWith('/portal_global_search')?new Promise(r=>{finish=r;}):Promise.resolve({ok:true,json:async()=>[]}));const w=dom.window,d=w.document;
 w.ManariGlobalSearch.search('Contrato');w.ManariGlobalSearch.clear();finish({ok:true,json:async()=>[{record_id:uuid,module:'contratos',module_title:'Contratos',title:'Teste',total:1}]});await wait();
 assert.equal(d.querySelectorAll('.global-search-item').length,0);assert.equal(d.getElementById('global-search-results').hidden,true);w.close();
});
test('rotas de serviços seguem a marca e preservam os formulários existentes',()=>{
 for(const name of ['ouvidoria','esic','decretos','atos']){
  const d=new JSDOM(file('www/'+name+'/index.html')).window.document;
  assert(d.body.classList.contains('tp-area'));assert(d.querySelector('.tp-area-mark img'));assert(d.querySelector('.tp-area-name'));assert(d.querySelector('main#conteudo'));
  assert(d.querySelector('.tp-area-bar'));assert(d.querySelector('link[href="/transparencia/servicos-20261222.css?v=1"]'));
  assert(d.querySelector('main form'),name);assert(!d.body.classList.contains('manari-emerald'));
  if(['ouvidoria','esic'].includes(name))assert(d.querySelector('.test-tag'));
 }
});
test('SQL tem restrição expressa de publicação, invoker e lista de módulos e campos',()=>{
 const sql=file('database/portal-global-search.sql');
 assert.match(sql,/SECURITY INVOKER/);assert.match(sql,/r\.status='published'/);assert.match(sql,/r\.module IN/);assert.match(sql,/v\.key IN/);
 assert.doesNotMatch(sql,/'saude_filas'|'creches'|'esic_sigilo'|'ouvidoria'|'esic'|'cpf'|'email'|'password'/);
 assert.match(sql,/GRANT EXECUTE.*TO anon, authenticated/);assert.match(file(root+'consultas/consulta.js'),/exactRecord\?\{id:'eq\.'\+exactRecord\}/);
});
test('PDF é localizado pela pesquisa textual e abre página exata; resultados documentais não confundem as contagens',async()=>{
 const calls=[],docRow={record_id:uuid,module:'leis',module_title:'Leis',title:'Lei de teste',reference_year:'2026',page_number:3,matched_pages:2,method:'ocr',total:1,source_url:'https://dxvqiiawthxwkypvsxci.supabase.co/storage/v1/object/public/portal-documentos/leis/teste.pdf'};
 const dom=setup(async(url,opts)=>{calls.push([String(url),opts]);return {ok:true,json:async()=>String(url).endsWith('/portal_search_document_pages')?[docRow]:[]};});
 const w=dom.window,d=w.document;w.ManariGlobalSearch.search('reparcelamento');await wait();
 assert.equal(d.getElementById('global-search-panel-documents').hidden,false);assert.match(d.getElementById('global-doc-status').textContent,/1 documento localizado/);
 assert.match(d.querySelector('#global-doc-list a[href*="page=3"]').href,/#page=3$/);
 assert.match(d.getElementById('global-doc-list').textContent,/OCR/);assert.match(d.getElementById('global-search-status').textContent,/Nenhum registro/);
 assert.equal(calls.filter(([u])=>u.endsWith('/portal_search_document_pages')).length,1);w.close();
});
test('filtros são enviados ao banco para toda a pesquisa, e não apenas para a página carregada',async()=>{
 const calls=[];const dom=setup(async(url,opts)=>{calls.push([String(url),opts]);return {ok:true,json:async()=>String(url).includes('portal_module_schemas')?[{module:'contratos',title:'Contratos'}]:[]};});
 const w=dom.window,d=w.document;w.ManariGlobalSearch.search('Martins');await wait();
 const module=d.getElementById('global-search-module'),year=d.getElementById('global-search-year'),dept=d.getElementById('global-search-department');
 module.value='contratos';year.value='2026';dept.value='licitacoes';module.dispatchEvent(new w.Event('change'));await wait();
 for(const end of ['/portal_global_search_filtered','/portal_search_document_pages']){
  const req=calls.filter(([u])=>u.endsWith(end)).at(-1);assert(req);
  const p=JSON.parse(req[1].body);assert.equal(p.p_module,'contratos');assert.equal(p.p_year,'2026');assert.equal(p.p_department,'licitacoes');
 }
 w.close();
});
test('não apresenta URL fora do armazenamento público autorizado',async()=>{
 const row={record_id:uuid,module:'leis',title:'Inseguro',module_title:'Leis',source_url:'https://example.test/falso.pdf',page_number:1,method:'text',total:1};
 const dom=setup(async(url)=>({ok:true,json:async()=>String(url).endsWith('/portal_search_document_pages')?[row]:[]}));
 const w=dom.window;w.ManariGlobalSearch.search('lei');await wait();assert.equal(w.document.querySelectorAll('#global-doc-list article').length,0);w.close();
});
test('índice documental explícito, vetores pré-calculados e RLS invalidam documentos retirados ou alterados',()=>{
 const sql=file('database/portal-document-search.sql');
 assert.match(sql,/ENABLE ROW LEVEL SECURITY/);assert.match(sql,/USING gin\(search_vector\)/);
 assert.match(sql,/r\.status='published'/);assert.match(sql,/r\.file_url=portal_document_search_pages\.source_url/);
 assert.match(sql,/r\.updated_at=portal_document_search_pages\.record_updated_at/);assert.match(sql,/SECURITY INVOKER/);
 assert.doesNotMatch(sql,/GRANT (?:INSERT|UPDATE|DELETE|ALL).*TO anon/i);
 const m=JSON.parse(file('docs/indice-documental-lote-20261222.json'));assert(m.documents.length>0);for(const x of m.documents){assert.match(x.sha256,/^[0-9a-f]{64}$/);assert(x.pages.length>0);assert(!x.text);}
});

test('anexos possuem índice por arquivo e página e exigem vínculo exato vigente',()=>{
 const sql=file('database/portal-document-search.sql');
 const migration=file('database/portal-document-search-attachments.sql');
 for(const s of [sql,migration]){
  assert.match(s,/PRIMARY KEY \(record_id,source_url,page_number\)/);
  assert.match(s,/r\.module='prestacao_contas'/);
  assert.match(s,/btrim\(lines\.line,.*\)=portal_document_search_pages\.source_label\|\|' — '\|\|portal_document_search_pages\.source_url/);
  assert.match(s,/PARTITION BY m\.record_id,m\.source_url/);
  assert.match(s,/count\(DISTINCT \(record_id,source_url\)\)/);
 }
 const m=JSON.parse(file('docs/indice-documental-anexos-lote1-20261222.json'));
 assert.equal(new Set(m.documents.map(d=>d.id+'|'+d.source_url)).size,6);
 assert.equal(m.documents.reduce((n,d)=>n+d.pages.length,0),10);
 for(const x of m.documents){assert(x.source_url.endsWith('.pdf'));assert(x.source_label);assert(x.omit_etce_footer);assert(!x.text);}
});

test('dois anexos do mesmo registro aparecem como PDFs distintos com páginas próprias',async()=>{
 const base='https://dxvqiiawthxwkypvsxci.supabase.co/storage/v1/object/public/portal-documentos/prestacao_contas/';
 const rows=['balanco-financeiro','balanco-orcamentario'].map((name,i)=>({record_id:uuid,module:'prestacao_contas',module_title:'Prestação de Contas',title:name,reference_year:'2022',page_number:i+4,matched_pages:1,method:'text',total:2,source_url:base+name+'.pdf'}));
 const dom=setup(async(url)=>({ok:true,json:async()=>String(url).endsWith('/portal_search_document_pages')?rows:[]}));
 const w=dom.window,d=w.document;w.ManariGlobalSearch.search('receitas');await wait();
 assert.equal(d.querySelectorAll('#global-doc-list article').length,2);
 assert.deepEqual([...d.querySelectorAll('#global-doc-list a[href*="#page="]')].map(a=>a.href),[base+'balanco-financeiro.pdf#page=4',base+'balanco-orcamentario.pdf#page=5']);
 assert.match(d.getElementById('global-doc-status').textContent,/2 documentos localizados/);
 w.close();
});

test('Controle Interno aparece no filtro e nos cards de PDFs revisados',async()=>{
 const calls=[],doc={record_id:uuid,module:'controle_interno',module_title:'Controle Interno',title:'Parecer de teste',reference_year:'2023',page_number:2,matched_pages:1,method:'text',total:1,source_url:'https://dxvqiiawthxwkypvsxci.supabase.co/storage/v1/object/public/portal-documentos/prestacao_contas/parecer-teste.pdf'};
 const dom=setup(async(url,opts)=>{const u=String(url);calls.push([u,opts]);return {ok:true,json:async()=>u.includes('portal_module_schemas')?[{module:'controle_interno',title:'Controle Interno'},{module:'esic',title:'Canal restrito'}]:u.endsWith('/portal_search_document_pages')?[doc]:[]};});
 const w=dom.window,d=w.document;w.ManariGlobalSearch.search('dívida consolidada');await wait();
 const mod=d.getElementById('global-search-module'),year=d.getElementById('global-search-year');
 assert([...mod.options].some(o=>o.value==='controle_interno'));assert(![...mod.options].some(o=>o.value==='esic'));
 assert.equal(d.querySelectorAll('#global-doc-list article').length,1);
 assert.match(d.querySelector('#global-doc-list a[href*="modulo="]').href,new RegExp('modulo=controle_interno&registro='+uuid));
 assert.match(d.querySelector('#global-doc-list a[href*="#page="]').href,/#page=2$/);
 mod.value='controle_interno';year.value='2023';mod.dispatchEvent(new w.Event('change'));await wait();
 const req=calls.filter(([u])=>u.endsWith('/portal_search_document_pages')).at(-1);
 assert.equal(JSON.parse(req[1].body).p_module,'controle_interno');assert.equal(JSON.parse(req[1].body).p_year,'2023');
 assert.equal(d.querySelectorAll('#global-doc-list article').length,1);
 assert.match(d.getElementById('global-doc-list').textContent,/Controle Interno · 2023/);w.close();
});
