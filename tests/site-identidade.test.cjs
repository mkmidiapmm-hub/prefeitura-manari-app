const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
test('o site adota a identidade aprovada sem acionar o tema sazonal',()=>{
 const h=read('www/index.html'),s=read('www/sidebar-menu.js'),css=read('www/portal-emerald.css'),theme=read('www/site-identidade-manari.css');
 assert.match(h,/class="manari-emerald manari-emerald-portal manari-site-theme"/);
 assert.match(h,/id="homeBtn" aria-label="Ir para início"/);
 assert.doesNotMatch(h,/site-brand-(?:title|kicker|name)/);
 assert.match(h,/class="site-brand-mark"><img[^>]+alt="Prefeitura Municipal de Manari"/);
 assert.match(theme,/grid-template-columns:minmax\(0,1fr\)/);
 assert.doesNotMatch(theme,/site-brand-(?:title|kicker|name)/);
 assert.match(h,/site-identidade-manari\.css\?v=3/);
 assert.match(h,/id="siteAreaName" hidden/);
 assert.match(h,/site-area-header\.js\?v=1/);
 assert.doesNotMatch(h,/divino-natal-theme\.css|divino-natal-theme\.js/);
 assert.doesNotMatch(s,/divino-natal-theme\.(?:css|js)/);
 assert.doesNotMatch(css,/content:'DIVINO NATAL'/);
 assert.match(theme,/#173d7b/);
 assert.match(theme,/fundo-layout-manari\.webp/);
 assert.match(theme,/@media\(max-width:650px\)/);
 assert.match(h,/href="\/transparencia\/" class="menu-link"/);
});
test('páginas institucionais mantêm identidade própria e a campanha histórica permanece acessível',()=>{
 for(const p of ['noticias.html','localizacao.html','galeria.html','secretarias/index.html','cidade/index.html','carta-de-servicos/index.html','mapa-do-site/index.html','rh/index.html']){
   assert.match(read('www/'+p),/manari-site-theme manari-site-page/);
   assert.match(read('www/'+p),/site-identidade-manari\.css\?v=3/);
 }
 assert.doesNotMatch(read('www/transparencia/index.html'),/site-identidade-manari\.css/);
 assert.doesNotMatch(read('www/transparencia/gestao/index.html'),/site-identidade-manari\.css/);
 assert.doesNotMatch(read('www/rh/index.html'),/natal-awareness|Divino Natal/);
 assert.ok(fs.existsSync('www/divino-natal/festa.html'));
});
test('cache mantém o estilo novo e não altera a cor da aplicação antiga',async()=>{
 const sw=read('www/service-worker.js');
 assert.match(sw,/manari-v7-22-movimento-publico/);
 assert.match(sw,/'site-identidade-manari.css'/);
 assert.doesNotMatch(sw,/'divino-natal-theme\.(?:css|js)'/);
 const context=vm.createContext({URL,Response,Headers,self:{registration:{scope:'https://example.com/'},location:{origin:'https://example.com'},addEventListener(){}}});
 vm.runInContext(sw,context);
 const prepare=html=>context.prepareResponse({url:'https://example.com/',mode:'navigate'},new Response(html,{headers:{'content-type':'text/html'}})).then(r=>r.text());
 const current=await prepare('<html><head><meta name="theme-color" content="#000"></head><body class="manari-site-theme"></body></html>');
 assert.match(current,/name="theme-color" content="#173d7b"/);
 const old=await prepare('<html><head><meta name="theme-color" content="#000"></head><body></body></html>');
 assert.match(old,/name="theme-color" content="#fffefa"/);
});

const {JSDOM}=require('jsdom');
test('o cabeçalho segue as páginas abertas, o feed, os links diretos e o retorno ao início',async()=>{
 const dom=new JSDOM(read('www/index.html'),{url:'https://www.manari.pe.gov.br/#educacao',runScripts:'outside-only'});
 const w=dom.window,d=w.document,b=d.getElementById('homeBtn'),title=d.getElementById('siteAreaName'),main=d.getElementById('mainView');
 const tick=()=>new Promise(r=>w.queueMicrotask(r));
 const assertArea=(name)=>{assert.equal(title.textContent,name);assert.equal(title.hidden,!name);assert.equal(b.classList.contains('has-site-area'),!!name)};
 w.eval(read('www/site-area-header.js'));assertArea('Secretaria de Educação e Cultura');
 main.innerHTML='<div data-swipe-route="saude"></div>';await tick();assertArea('Secretaria de Saúde');
 main.innerHTML='<div data-swipe-route="saude" class="hcu-page"></div>';await tick();assertArea('Unidades de Saúde');
 main.innerHTML='<div data-swipe-route="infraestrutura"></div>';await tick();assertArea('Secretaria de Infraestrutura e Gestão Urbana');assert(title.classList.contains('is-very-long'));
 d.body.classList.add('manari-feed-home');await tick();assertArea('Feed de notícias');
 d.body.classList.remove('manari-feed-home');await tick();assertArea('Secretaria de Infraestrutura e Gestão Urbana');
 main.innerHTML='<div data-swipe-route="home"></div>';await tick();assertArea('');assert.equal(b.getAttribute('aria-label'),'Ir para início');
 w.history.replaceState(null,'','#inicio');w.dispatchEvent(new w.Event('popstate'));assertArea('');
 dom.window.close();
});
test('cada página independente tem marca, título de área e mantém a navegação',()=>{
 for(const [path,name] of Object.entries({"www/noticias.html":"Notícias","www/localizacao.html":"Localização e contato","www/galeria.html":"Galeria de fotos","www/secretarias/index.html":"Secretarias e órgãos","www/cidade/index.html":"A cidade","www/carta-de-servicos/index.html":"Carta de Serviços","www/mapa-do-site/index.html":"Mapa do site","www/rh/index.html":"Recursos Humanos","www/educacao/index.html":"Serviços da Educação","www/autenticidade/index.html":"Verificar autenticidade"})){
  const doc=new JSDOM(read(path)).window.document;
  assert.equal(doc.querySelector('header.site-area-header .site-area-name').textContent,name,path);
  assert.equal(doc.querySelector('header.site-area-header .site-brand-mark img').getAttribute('src'),'/assets/prefeitura-manari-branca.png');
  assert.ok(doc.querySelector('header.site-area-header .site-brand-logo-panel').getAttribute('href'));
  assert.match(read(path),/site-identidade-manari\.css\?v=3/);
 }
});
