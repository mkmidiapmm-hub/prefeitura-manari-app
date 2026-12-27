const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('jsdom');
const read=p=>fs.readFileSync(p,'utf8'),script=read('www/manari-motion.js');
function fixture({reduced=false,url='https://www.manari.pe.gov.br/',flag=true}={}){
 const dom=new JSDOM(`<!doctype html><html ${flag?'data-manari-motion':''}><head><style>*{opacity:1}</style></head><body><main id="mainView"><div class="hero" id="hero">Hero</div><div id="subjects"><a class="subject-card" id="topic" href="#assunto">Receitas</a></div><section class="directory-group" id="group" hidden><a class="directory-card" id="service" href="/transparencia/publicacoes/">Receita</a></section><table><tbody><tr><td class="directory-card" id="row">Dados</td></tr></tbody></table><input id="search" type="search"></main><dialog id="tp-menu"><div id="tp-menu-links"><a href="/">Início</a></div></dialog><div id="simpleModal" class="hidden"><div class="modal-card" id="modal">Detalhes</div></div><span id="siteAreaName" hidden></span></body></html>`,{url,runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document,animations=[],observed=new Set(),media={};
 w.matchMedia=q=>media[q]??=( {matches:q.includes('reduced')&&reduced,addEventListener(_,fn){this.change=fn}});
 w.HTMLElement.prototype.getBoundingClientRect=function(){return this.closest('[hidden],.hidden,dialog:not([open])')?{width:0,height:0,top:0,left:0,right:0,bottom:0}:{width:100,height:60,top:10,left:10,right:110,bottom:70}};
 w.HTMLElement.prototype.animate=function(frames,options){const a={id:'',cancelled:false,cancel(){this.cancelled=true;this.oncancel?.()}};animations.push({el:this,frames,options,a});return a};
 let callback;w.IntersectionObserver=class{constructor(cb){callback=cb}observe(el){observed.add(el)}unobserve(el){observed.delete(el)}};
 const tick=()=>new Promise(resolve=>w.requestAnimationFrame(()=>w.requestAnimationFrame(resolve)));
 const enter=(...els)=>callback(els.filter(el=>observed.has(el)).map(target=>({target,isIntersecting:true})));
 w.eval(script);
 return {w,d,animations,observed,media,tick,enter};
}
test('entrada de cartões tem movimento curto e escalonado, sem esconder ou modificar links e tabelas',async()=>{
 const x=fixture();await x.tick(); const hero=x.d.getElementById('hero'),topic=x.d.getElementById('topic'),row=x.d.getElementById('row');
 assert(x.observed.has(hero));assert(x.observed.has(topic));assert(!x.observed.has(row));x.enter(hero,topic);
 assert.equal(x.animations.length,2);assert.equal(x.animations[0].a.id,'manari-reveal');
 assert.equal(x.animations[0].options.duration,285);assert.equal(x.animations[1].options.delay,28);
 assert(x.animations[0].frames[0].opacity>0);assert.equal(topic.getAttribute('href'),'#assunto');assert.equal(topic.hidden,false);
 assert.equal(topic.style.opacity,'');x.enter(topic);assert.equal(x.animations.length,2);x.w.close();
});
test('grupos reabertos, conteúdo substituído e menu público recebem animação, sem atrasar navegação',async()=>{
 const x=fixture();await x.tick();const group=x.d.getElementById('group'),service=x.d.getElementById('service'),menu=x.d.getElementById('tp-menu');
 group.hidden=false;await x.tick();x.enter(service);assert.equal(x.animations.at(-1).el,service);
 group.hidden=true;await x.tick();group.hidden=false;await x.tick();x.enter(service);assert.equal(x.animations.filter(a=>a.el===service).length,2);
 menu.setAttribute('open','');await x.tick();x.enter(menu);assert.equal(x.animations.at(-1).el,menu);
 const old=x.d.getElementById('hero');x.d.getElementById('mainView').innerHTML='<div class="hero" id="new">Secretaria</div>';await x.tick();assert(!x.observed.has(old));x.enter(x.d.getElementById('new'));assert.equal(x.animations.at(-1).el.id,'new');x.w.close();
});
test('movimento reduzido, digitação e foco não atrasam leitura nem ações',async()=>{
 const r=fixture({reduced:true});await r.tick();assert.equal(r.observed.size,0);assert.equal(r.animations.length,0);r.w.close();
 const x=fixture();await x.tick();const topic=x.d.getElementById('topic');x.enter(topic);assert.equal(x.animations.length,1);
 topic.focus();assert(x.animations[0].a.cancelled);x.d.getElementById('search').dispatchEvent(new x.w.Event('input',{bubbles:true}));
 x.enter(x.d.getElementById('hero'));assert.equal(x.animations.length,1);x.media['(prefers-reduced-motion:reduce)'].matches=true;x.media['(prefers-reduced-motion:reduce)'].change();assert.equal(x.observed.size,0);x.w.close();
});
test('recursos dedicados cobrem páginas públicas, não são ativados na gestão e mantêm cache versionado',()=>{
 const pages=['index.html','transparencia/index.html','transparencia/publicacoes/index.html','transparencia/consultas/obras/index.html','educacao/index.html','rh/index.html','galeria.html','esic/index.html','ouvidoria/index.html','atos/index.html'];
 for(const path of pages){const h=read('www/'+path);assert.match(h,/<html data-manari-motion/);assert.match(h,/manari-motion\.css\?v=1/);assert.match(h,/manari-motion\.js\?v=1/)}
 assert.doesNotMatch(read('www/transparencia/gestao/index.html'),/data-manari-motion|manari-motion\.js/);
 assert.match(read('www/service-worker.js'),/manari-v7-22-movimento-publico/);
 assert.match(read('www/service-worker.js'),/'manari-motion.css','manari-motion.js'/);
 const css=read('www/manari-motion.css');assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/@view-transition/);
});
