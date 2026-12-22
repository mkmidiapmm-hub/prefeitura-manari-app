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
 const dom=setup(async(url,opts)=>{calls.push([url,opts]);return {ok:true,json:async()=>Array.from({length:JSON.parse(opts.body).p_offset?1:25},()=>row)};});
 const w=dom.window,d=w.document;w.ManariGlobalSearch.search('Nome de teste');await wait();
 assert.equal(calls.length,1);assert.equal(calls[0][1].method,'POST');assert.equal(JSON.parse(calls[0][1].body).p_query,'Nome de teste');
 assert.equal(d.querySelectorAll('.global-search-item').length,25);
 assert.match(d.querySelector('.global-search-item a').href,new RegExp('modulo=contratos&registro='+uuid));
 assert.equal(d.getElementById('global-search-more').hidden,false);d.getElementById('global-search-more').click();await wait();
 assert.equal(JSON.parse(calls[1][1].body).p_offset,25);assert.equal(d.querySelectorAll('.global-search-item').length,26);
 assert.equal(d.getElementById('global-search-more').hidden,true);w.ManariGlobalSearch.clear();assert.equal(d.getElementById('global-search-results').hidden,true);w.close();
});
test('erro não se confunde com ausência; busca não envia CPF ou e-mail',async()=>{
 let n=0;const dom=setup(async()=>{n++;return {ok:false};});const w=dom.window,d=w.document;
 w.ManariGlobalSearch.search('123.456.789-00');await wait();assert.equal(n,0);
 w.ManariGlobalSearch.search('teste@example.test');await wait();assert.equal(n,0);
 w.ManariGlobalSearch.search('Contrato');await wait();assert.equal(n,1);assert.match(d.getElementById('global-search-status').textContent,/Não foi possível/);w.close();
});
test('resposta tardia não aparece depois de limpar ou trocar pesquisa',async()=>{
 let finish;const dom=setup(()=>new Promise(r=>{finish=r;}));const w=dom.window,d=w.document;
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
