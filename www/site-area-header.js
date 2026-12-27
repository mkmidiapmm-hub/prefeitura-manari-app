// Cabeçalho acompanha a área efetivamente aberta, sem interferir na navegação.
(() => {
  'use strict';
  const brand=document.getElementById('homeBtn'), title=document.getElementById('siteAreaName'), main=document.getElementById('mainView');
  if(!brand||!title||!main)return;
  const names=Object.freeze({
    feed:'Feed de notícias',saude:'Secretaria de Saúde',educacao:'Secretaria de Educação e Cultura',
    assistencia:'Secretaria de Assistência Social',financas:'Secretaria de Finanças',
    infraestrutura:'Secretaria de Infraestrutura e Gestão Urbana',agricultura:'Secretaria de Agricultura',
    administracao:'Secretaria de Administração',esportes:'Secretaria de Esportes',
    mulher:'Coordenadoria da Mulher',comunicacao:'Comunicação',tributos:'Tributos',rh:'Recursos Humanos',
    seguranca:'Segurança e Proteção',transportes:'Transportes',controle:'Controle Interno',
    cras:'CRAS',creas:'CREAS',ouvidoria:'Ouvidoria',planejamento:'Planejamento e Desenvolvimento',
    juridico:'Assessoria Jurídica','saude-unidades':'Unidades de Saúde'
  });
  const aliases=Object.freeze({gcm:'seguranca',gcmm:'seguranca',cgm:'seguranca','seguranca-e-protecao':'seguranca'});
  function activeArea(){
    if(document.body.classList.contains('manari-feed-home'))return 'feed';
    // O hash pode ficar temporariamente desatualizado enquanto o conteúdo muda.
    const page=main.querySelector('[data-swipe-route]');
    if(page)return page.classList.contains('hcu-page')?'saude-unidades':page.dataset.swipeRoute;
    const feed=document.getElementById('manariFeed');
    if(!feed && new URLSearchParams(location.search).has('post'))return 'feed';
    const hash=location.hash.slice(1);
    return Object.hasOwn(aliases,hash)?aliases[hash]:hash;
  }
  function update(){
    const route=activeArea(), name=Object.hasOwn(names,route)?names[route]:'';
    if(title.textContent!==name)title.textContent=name;
    title.hidden=!name;
    brand.classList.toggle('has-site-area',!!name);
    title.classList.toggle('is-long',name.length>23);
    title.classList.toggle('is-very-long',name.length>38);
    brand.setAttribute('aria-label',name?'Ir para início — '+name:'Ir para início');
  }
  // O app usa pushState e o Feed alterna uma classe no body; observar o conteúdo
  // renderizado evita alterar o histórico ou interceptar cliques/serviços.
  const observer=new MutationObserver(update);
  observer.observe(main,{childList:true,subtree:true});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  window.addEventListener('hashchange',update);
  window.addEventListener('popstate',update);
  window.addEventListener('pageshow',update);
  update();
})();
