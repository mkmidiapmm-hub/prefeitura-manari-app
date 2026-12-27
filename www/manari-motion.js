// Movimento das áreas públicas. Nunca bloqueia cliques, navegação, leitura ou carregamento.
(() => {
  'use strict';
  const doc=document, root=doc.documentElement;
  if(!root.hasAttribute('data-manari-motion')||!window.matchMedia||!window.MutationObserver||
     location.pathname.startsWith('/transparencia/gestao')||new URLSearchParams(location.search).has('editar'))return;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)'), printing=matchMedia('print');
  const targets=[
    'main .hero','main .tp-hero','main .mg-hero','main .intro','main .emendas-intro','main .budget-hero',
    'main>h1','main>.filters','main>.publication','main>.panel','main .section-head','main .block-head','main .strip-heading',
    '.tp-area-search','main .tp-area-detail-intro','main .section-title','main .emendas-note',
    'main .climate-notice','main .weather-now','main .quick-value','main .secretaria-chip',
    'main .feature-card','main .service-card','main .popular-card','main .sector-service-tile',
    'main .action-band','main .program-band','main .tp-quick-card','main .subject-card','main .directory-card',
    'main .essential-card','main .directory-shortcuts a','main .emendas-grid>a','main .budget-card',
    'main .map-group','main .news-card','main .mg-tile','main .hcu-card','main .publication',
    'main .services>a','main .service-grid>.card','main .sector-grid>.card','main .sector-grid>article',
    '#homePublicacoes .home-pub-head','#homePublicacoes .home-pub-tabs',
    '#manariFeed .mf-heading','#manariFeed .mf-filters','#manariFeed .mf-post',
    '#global-search-results','#global-search-panel-records','#global-search-panel-documents',
    '#tp-menu[open]','#tp-menu-links a','#mo-view[open]','#mg-lightbox[open]',
    '#simpleModal .modal-card'
  ].join(',');
  const excluded='table,iframe,svg,.op-ripple,.mve-toolbar,.mpa-overlay,.mpcms-overlay,#adminModal,.admin-panel,#admin,#staff-area,#profile-area,[data-manari-no-motion]';
  const titleSelector='#siteAreaName,.tp-brand-name,.tp-area-name';
  const seen=new WeakSet(), waiting=new Set(), playing=new Map(), titleText=new WeakMap();
  const pending=new Set();let frame=0,lastInput=-Infinity;
  const enabled=()=>!reduced.matches&&!printing.matches&&!doc.body?.classList.contains('mve-editing')&&!doc.body?.classList.contains('education-dashboard');
  const allowed=el=>el?.nodeType===1&&el.isConnected&&!el.closest(excluded);
  function visible(el){
    const r=el.getBoundingClientRect(), h=window.innerHeight||root.clientHeight, w=window.innerWidth||root.clientWidth;
    return !!(r.width&&r.height&&r.bottom>0&&r.right>0&&r.top<h+12&&r.left<w&&getComputedStyle(el).visibility!=='hidden');
  }
  function cancel(el){
    const a=playing.get(el);if(a){playing.delete(el);try{a.cancel()}catch{}}
  }
  function animate(el,index=0,small=false){
    const modal=el.matches('dialog,#simpleModal .modal-card');
    if(!enabled()||!allowed(el)||!visible(el)||typeof el.animate!=='function'||performance.now()-lastInput<280||(!modal&&el.contains(doc.activeElement)&&doc.activeElement!==doc.body))return;
    cancel(el);
    const base=Number(getComputedStyle(el).opacity);if(!Number.isFinite(base)||base<.1)return;
    // Usamos translate individual, não transform: preserva o layout e os efeitos existentes.
    try{
      const a=el.animate([{opacity:base*(small||modal ? .85 : .57),translate:small||modal?'0 5px':'0 10px'},{opacity:base,translate:'0 0'}],
        {duration:small||modal?200:285,delay:small||modal?0:Math.min(index*28,112),easing:'cubic-bezier(.2,.65,.3,1)',fill:'backwards'});
      a.id='manari-reveal';playing.set(el,a);
      const done=()=>{if(playing.get(el)===a)playing.delete(el)};
      a.onfinish=done;a.oncancel=done;
    }catch{}
  }
  const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    let index=0;
    for(const e of entries){
      if(!e.isIntersecting)continue;
      io.unobserve(e.target);waiting.delete(e.target);
      if(!allowed(e.target)||seen.has(e.target))continue;
      seen.add(e.target);animate(e.target,index++);
    }
  },{rootMargin:'0px 0px 12px 0px',threshold:0}):null;
  function register(el){
    if(!allowed(el)||seen.has(el)||waiting.has(el))return;
    if(io){waiting.add(el);io.observe(el)}
    else if(visible(el)){seen.add(el);animate(el)}
  }
  function visit(scope,fn){
    if(!allowed(scope))return;
    if(scope.matches(targets))fn(scope);
    // Limitamos trabalho em inserções massivas; tabelas e seus registros não são animados.
    let count=0;
    for(const el of scope.querySelectorAll(targets)){if(++count>300)break;fn(el)}
  }
  function reset(scope){
    visit(scope,el=>{seen.delete(el);waiting.delete(el);io?.unobserve(el);cancel(el)});
  }
  function updateTitle(el){
    if(!allowed(el)||!el.matches(titleSelector))return;
    const value=el.textContent.trim();
    if(titleText.get(el)===value)return;
    titleText.set(el,value);
    if(value)animate(el,0,true);
  }
  function flush(){
    frame=0;
    if(!enabled()){pending.clear();return}
    const scopes=[...pending];pending.clear();
    for(const scope of scopes)visit(scope,register);
  }
  function queue(scope){
    if(!allowed(scope)||!enabled())return;
    // Não percorremos o documento inteiro a cada mudança de texto ou ícone.
    if([...pending].some(parent=>parent.contains(scope)))return;
    for(const child of pending)if(scope.contains(child))pending.delete(child);
    pending.add(scope);
    if(!frame)frame=requestAnimationFrame(flush);
  }
  function changed(records){
    let removed=false;
    for(const r of records){
      if(r.type==='attributes'){
        const el=r.target, attr=r.attributeName;
        if(!allowed(el))continue;
        if(attr==='class'){
          if(el.matches('#simpleModal')){
            if(el.classList.contains('hidden'))reset(el);else queue(el);
          }
          continue;
        }
        const was=r.oldValue!==null, is=el.hasAttribute(attr);
        if(was===is)continue;
        if(attr==='open'&&el.tagName!=='DIALOG'&&el.tagName!=='DETAILS')continue;
        if(attr==='hidden'?is:!is)reset(el);else queue(el);
        // O seletor [open] deixa de combinar após fechar.
        if(attr==='open'&&!is&&el.tagName==='DIALOG'){seen.delete(el);waiting.delete(el);io?.unobserve(el);cancel(el)}
      }else{
        const title=r.target.nodeType===1?r.target.closest(titleSelector):null;
        if(title)updateTitle(title);
        for(const node of r.addedNodes)if(node.nodeType===1)queue(node);
        if(r.removedNodes.length)removed=true;
      }
    }
    if(removed){
      for(const el of waiting)if(!el.isConnected){io?.unobserve(el);waiting.delete(el)}
      for(const el of playing.keys())if(!el.isConnected)cancel(el);
    }
  }
  function stop(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;pending.clear();
    for(const el of waiting)io?.unobserve(el);
    waiting.clear();
    for(const el of [...playing.keys()])cancel(el);
  }
  function preference(){if(!enabled())stop();else queue(doc.body)}
  // Durante digitação, os resultados continuam instantâneos e sem novos efeitos.
  doc.addEventListener('input',e=>{if(e.target.matches?.('input,select,textarea')){lastInput=performance.now();for(const el of [...playing.keys()])cancel(el)}},{passive:true,capture:true});
  doc.addEventListener('focusin',e=>{for(const el of [...playing.keys()])if(el.contains(e.target))cancel(el)},{passive:true});
  for(const mq of [reduced,printing]){if(mq.addEventListener)mq.addEventListener('change',preference);else mq.addListener?.(preference)}
  function start(){
    const observer=new MutationObserver(changed);
    observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open'],attributeOldValue:true});
    const modal=doc.getElementById('simpleModal');
    if(modal)observer.observe(modal,{attributes:true,attributeFilter:['class'],attributeOldValue:true});
    for(const el of doc.querySelectorAll(titleSelector))titleText.set(el,el.textContent.trim());
    if(enabled())queue(doc.body);
    window.addEventListener('pageshow',preference);
    window.addEventListener('pagehide',stop);
  }
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
