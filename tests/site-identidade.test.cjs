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
 assert.match(h,/site-identidade-manari\.css\?v=2/);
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
   assert.match(read('www/'+p),/site-identidade-manari\.css\?v=1/);
 }
 assert.doesNotMatch(read('www/transparencia/index.html'),/site-identidade-manari\.css/);
 assert.doesNotMatch(read('www/transparencia/gestao/index.html'),/site-identidade-manari\.css/);
 assert.doesNotMatch(read('www/rh/index.html'),/natal-awareness|Divino Natal/);
 assert.ok(fs.existsSync('www/divino-natal/festa.html'));
});
test('cache mantém o estilo novo e não altera a cor da aplicação antiga',async()=>{
 const sw=read('www/service-worker.js');
 assert.match(sw,/manari-v7-20-cabecalho-site/);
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
