const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const root='www/transparencia';
const file=(s)=>fs.readFileSync(s,'utf8');
const pages=fs.readdirSync(root,{recursive:true}).filter(x=>x.endsWith('index.html')&&x!=='index.html'&&!x.startsWith('gestao/'));
test('todas as páginas públicas internas usam a faixa, o título da área, a marca original e os atalhos',()=>{
 assert(pages.length>=30);
 for(const name of pages){
  const html=file(path.join(root,name)),dom=new JSDOM(html),doc=dom.window.document;
  assert(doc.body.classList.contains('tp-area'),name);
  assert(doc.querySelector('.tp-area-header .tp-area-name').textContent.trim(),name);
  assert.notEqual(doc.querySelector('.tp-area-name').textContent.trim(),'Portal da Transparência',name);
  assert.equal(doc.querySelector('.tp-area-mark img').getAttribute('src'),'/assets/prefeitura-manari-branca.png');
  assert(doc.querySelector('main#conteudo'),name);
  assert.equal(doc.querySelectorAll('.tp-area-bar a').length,3,name);
  assert(doc.querySelector('.tp-area-strip'),name);
  if(name.startsWith('contracheque/')){
   assert.equal(doc.querySelectorAll('form,input,script').length,0);
   assert.match(html,/\.tp-area-header/);
  }else{
   assert(doc.querySelector('link[href="/transparencia/areas-20261222.css?v=1"]'),name);
   assert.equal(doc.querySelector('.tp-area-search form').getAttribute('action'),'/transparencia/',name);
   assert(doc.querySelector('.tp-area-search form input[name=q]'),name);
  }
  if(name.startsWith('consultas/')||name.startsWith('publicacoes/')){
   assert(doc.querySelector('main form.filters #query'),name);
   assert(doc.querySelector('main #csv'),name);
   assert(doc.querySelector('main #pdf'),name);
   assert(doc.querySelector('main table'),name);
  }
  dom.window.close();
 }
});
test('a busca global não muda os filtros da tabela nem a segurança do contracheque',()=>{
 const js=file(root+'/consultas/consulta.js');
 assert.doesNotMatch(js,/doc\.querySelector\('form'\)/);
 assert.match(js,/doc\.querySelector\('form\.filters'\)\.reset\(\)/);
 assert.match(js,/doc\.querySelector\('form\.filters'\)\.onsubmit/);
 assert.doesNotMatch(file(root+'/gestao/index.html'),/areas-20261222/);
});
test('a faixa acompanha os assuntos, a pesquisa e o retorno ao início da home',()=>{
 const dom=new JSDOM(file(root+'/index.html'),{url:'https://www.manari.pe.gov.br/transparencia/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,doc=w.document;
 w.ManariServiceDirectory={norm:s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()};
 w.matchMedia=()=>({matches:true});w.HTMLElement.prototype.scrollIntoView=function(){};
 w.eval(file(root+'/directory.js'));
 assert.equal(doc.querySelector('.tp-brand-name').textContent,'TRANSPARÊNCIA');
 const groupIds=[...doc.querySelectorAll('.directory-group')].map(g=>g.id);
 for(const id of groupIds){
  w.history.pushState(null,'','#'+id);w.dispatchEvent(new w.HashChangeEvent('hashchange'));
  assert.equal(doc.querySelector('.tp-brand-name').textContent,doc.getElementById(id).querySelector('h3').textContent.toLocaleUpperCase('pt-BR'),id);
  assert.equal(doc.querySelector('.tp-brand-kicker').hidden,true,id);
 }
 const q=doc.getElementById('directory-query');q.value='Contratos';q.dispatchEvent(new w.Event('input'));
 assert.equal(doc.querySelector('.tp-brand-name').textContent,'RESULTADO DA BUSCA');
 doc.getElementById('directory-back').click();
 assert.equal(doc.querySelector('.tp-brand-name').textContent,'TRANSPARÊNCIA');
 assert.equal(doc.querySelector('.tp-brand-kicker').hidden,false);
 dom.window.close();
});
test('consultas genéricas mostram o nome do módulo mesmo antes da carga, e acompanham o título oficial',async()=>{
 const catalog=require('../www/transparency-catalog.js'); 
 for(const key of ['contratos','receitas','despesas','licitacoes','emendas','ordem_pagamentos']){
  const dom=new JSDOM(file(root+'/publicacoes/index.html'),{url:'https://www.manari.pe.gov.br/transparencia/publicacoes/?modulo='+key,runScripts:'outside-only'});
  const w=dom.window,doc=w.document,area=doc.querySelector('.tp-area-name');
  w.ManariTransparencyCatalog=catalog;
  w.eval(file(root+'/area-title-20261222.js'));
  assert.equal(area.textContent,catalog.modules.find(x=>x.module===key).title);
  doc.querySelector('main h1').textContent='Título oficial atualizado';
  await new Promise(resolve=>queueMicrotask(resolve));
  assert.equal(area.textContent,'Título oficial atualizado');
  dom.window.close();
 }
});
test('tema é responsivo, preserva a impressão e mantém cache versionado',()=>{
 const css=file(root+'/areas-20261222.css');
 assert.match(css,/@media\(max-width:650px\)/);
 assert.match(css,/@media print/);
 assert.match(css,/manari-high-contrast/);
 assert.match(css,/fundo-layout-manari\.webp/);
 assert.match(file('www/service-worker.js'),/manari-v7-22-movimento-publico/);
});
