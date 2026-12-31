(() => {
  'use strict';
  const $=id=>document.getElementById(id), box=$('global-search-results');
  if(!box)return;
  const SIZE=25, mod=$('global-search-module'), dept=$('global-search-department'), year=$('global-search-year');
  const departments={administracao:'Administração',agricultura:'Agricultura',assistencia:'Assistência Social',contabilidade_planejamento:'Contabilidade e Planejamento',controle_interno:'Controle Interno',convenios:'Convênios',cultura_incentivos:'Cultura e Incentivos',educacao:'Educação',esportes:'Esportes',financas:'Finanças',juridico:'Jurídico',licitacoes:'Licitações',obras:'Obras',ouvidoria:'Ouvidoria',patrimonio:'Patrimônio',rh:'Recursos Humanos',saude:'Saúde',transportes:'Transportes',tributacao:'Tributação'};
  const allowed=new Set('atas_srp balanco_anual carta_servicos concursos_selecoes conselho_fundeb conselho_saude contratos convenios dados_abertos decretos despesas despesas_por_funcao dispensas_inexigibilidades emendas estrutura julgamento_contas ldo leis lgpd licitacoes loa ouvidoria_atendimento perguntas_frequentes portarias ppa prestacao_contas receitas receitas_natureza rgf rreo sancionados saude_planos saude_servicos sic_atendimento tabela_remuneratoria transferencias servidores_remuneracoes cadastro_servidores remuneracao_individual_exportada folha_pagamento diarias obras_publicas fiscais_contratos plano_contratacoes auditorias controle_interno terceirizados educacao_planos projetos_incentivados conselho_assistencia planejamento_estrategico tabela_diarias obras_paralisadas ordem_pagamentos lai_normas relatorio_gestao'.split(' '));
  const states={
    records:{list:$('global-search-list'),status:$('global-search-status'),more:$('global-search-more'),panel:$('global-search-panel-records'),tab:$('global-search-tab-records'),name:'Registros publicados',offset:0,seq:0,total:null},
    documents:{list:$('global-doc-list'),status:$('global-doc-status'),more:$('global-doc-more'),panel:$('global-search-panel-documents'),tab:$('global-search-tab-documents'),name:'Dentro dos documentos',offset:0,seq:0,total:null}
  };
  let query='',active='records',manualTab=false,metadataLoaded=false;
  function create(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
  function openTab(key,manual=false){active=key;if(manual)manualTab=true;for(const [name,s]of Object.entries(states)){s.panel.hidden=name!==key;s.tab.setAttribute('aria-pressed',String(name===key));}}
  function resetResults(){for(const s of Object.values(states)){s.seq++;s.controller?.abort();s.offset=0;s.total=null;s.list.replaceChildren();s.status.textContent='';s.more.hidden=true;s.tab.textContent=s.name;}}
  function clear(){resetResults();query='';box.hidden=true;manualTab=false;mod.value=dept.value=year.value='';$('global-search-filter-box').open=false;$('global-search-filter-summary').textContent='Filtrar resultados';openTab('records');}
  function recordUrl(row){
    const id=row.record_id;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!allowed.has(row.module))return '';
    if(row.module==='decretos')return '/decretos/?registro='+encodeURIComponent(id)+'#registro-'+encodeURIComponent(id);
    if(['leis','portarias'].includes(row.module))return '/atos/?tipo='+row.module+'&registro='+encodeURIComponent(id);
    return '/transparencia/publicacoes/?modulo='+row.module+'&registro='+encodeURIComponent(id);
  }
  function documentUrl(row){
    try{const u=new URL(row.source_url);const page=Number(row.page_number);if(u.origin!=='https://dxvqiiawthxwkypvsxci.supabase.co'||u.username||u.password||u.search||!u.pathname.startsWith('/storage/v1/object/public/portal-documentos/')||!u.pathname.toLowerCase().endsWith('.pdf')||!Number.isInteger(page)||page<1||page>2000)return '';u.hash='page='+page;return u.href;}catch{return '';}
  }
  function link(href,label,cls){const a=create('a',label,cls);a.href=href;return a;}
  function card(row,key){
    const href=recordUrl(row);if(!href)return null;
    const item=create('article','','global-search-item');
    item.append(create('p',row.module_title+(row.reference_year?' · '+row.reference_year:''),'global-search-category'));
    const title=create('h4');title.append(link(href,row.title||'Registro público'));item.append(title);
    if(key==='documents'){
      const pdf=documentUrl(row);if(!pdf)return null;
      item.append(create('p','Encontrado na página '+row.page_number+(Number(row.matched_pages)>1?' · '+row.matched_pages+' páginas correspondentes':'')+(row.method==='ocr'?' · texto reconhecido por OCR':'') ,'global-search-category'));
      const pdfLink=link(pdf,'Abrir PDF na página encontrada →','global-search-link');pdfLink.target='_blank';pdfLink.rel='noopener noreferrer';item.append(pdfLink,document.createTextNode(' · '));
      item.append(link(href,'Ver registro','global-search-link'));
    }else item.append(link(href,'Abrir registro e documentos →','global-search-link'));
    return item;
  }
  async function metadata(){
    if(metadataLoaded)return;metadataLoaded=true;
    Object.entries(departments).sort((a,b)=>a[1].localeCompare(b[1],'pt-BR')).forEach(([v,t])=>dept.add(new Option(t,v)));
    try{
      const cfg=window.MANARI_PUBLIC_CONFIG;
      const u=new URL(cfg.supabaseUrl+'/rest/v1/portal_module_schemas');
      u.searchParams.set('select','module,title');u.searchParams.set('active','eq.true');u.searchParams.set('order','title.asc');
      const r=await fetch(u,{headers:{apikey:cfg.supabaseAnonKey},cache:'no-store'});if(!r.ok)throw Error();
      const rows=await r.json();for(const x of rows)if(allowed.has(x.module)&&typeof x.title==='string')mod.add(new Option(x.title,x.module));
    }catch{for(const name of [...allowed].sort())mod.add(new Option(name.replace(/_/g,' '),name));}
  }
  function params(){const y=year.value.trim();return {p_module:allowed.has(mod.value)?mod.value:null,p_department:Object.hasOwn(departments,dept.value)?dept.value:null,p_year:/^(19|20)\d{2}$/.test(y)?y:null};}
  async function fetchPage(key){
    const s=states[key],current=++s.seq;s.controller?.abort();s.controller=new AbortController();
    const skip=s.offset,requested=query,filter=params(),filtered=Object.values(filter).some(Boolean);
    s.more.hidden=true;s.status.textContent=skip?'Carregando mais resultados…':key==='records'?'Pesquisando os registros publicados…':'Pesquisando dentro dos PDFs revisados…';
    try{
      const cfg=window.MANARI_PUBLIC_CONFIG;if(!cfg?.supabaseUrl||!cfg?.supabaseAnonKey)throw Error('Configuração indisponível');
      const rpc=key==='documents'?'portal_search_document_pages':filtered?'portal_global_search_filtered':'portal_global_search';
      const body={p_query:requested,p_offset:skip,p_limit:SIZE,...(key==='documents'||filtered?filter:{})};
      const response=await fetch(cfg.supabaseUrl+'/rest/v1/rpc/'+rpc,{method:'POST',headers:{apikey:cfg.supabaseAnonKey,'Content-Type':'application/json'},body:JSON.stringify(body),signal:s.controller.signal,cache:'no-store'});
      if(!response.ok)throw Error('Pesquisa indisponível');const data=await response.json();if(current!==s.seq)return;if(!Array.isArray(data))throw Error('Resposta inválida');
      s.total=Number(data[0]?.total??skip);
      for(const row of data){const item=card(row,key);if(item)s.list.append(item);}
      s.offset=skip+data.length;
      const noun=key==='documents'?'documento':'registro';
      s.status.textContent=s.total?s.total.toLocaleString('pt-BR')+' '+noun+(s.total===1?' localizado':'s localizados')+' · exibindo '+s.offset.toLocaleString('pt-BR'):'Nenhum '+noun+' localizado '+(key==='documents'?'nas páginas revisadas e indexadas.':'nos registros disponíveis.');
      s.tab.textContent=s.name+' ('+s.total.toLocaleString('pt-BR')+')';
      s.more.hidden=s.offset>=s.total||data.length<SIZE||s.offset>=50000;
      if(!manualTab&&states.records.total===0&&states.documents.total>0)openTab('documents');
    }catch(error){if(current!==s.seq||error.name==='AbortError')return;s.status.textContent='Não foi possível concluir esta pesquisa. Tente novamente.';s.more.textContent='Tentar novamente';s.more.hidden=false;}
  }
  function valid(){
    const status=states.records.status;
    if(query.length<2||query.length>120){status.textContent='Digite de 2 a 120 caracteres para pesquisar.';return false;}
    if(/@|\d{3}[. -]?\d{3}[. -]?\d{3}[-. ]?\d{2}/.test(query)){status.textContent='Por segurança, pesquise por nome, assunto ou número de ato, sem CPF ou e-mail.';return false;}
    if(!/[\p{L}\p{N}]{2}/u.test(query)){status.textContent='Digite palavras ou números para pesquisar.';return false;}return true;
  }
  function run(){const activeFilters=Object.values(params()).filter(Boolean).length;$('global-search-filter-summary').textContent=activeFilters?'Filtrar resultados · '+activeFilters+' ativo'+(activeFilters===1?'':'s'):'Filtrar resultados';resetResults();manualTab=false;openTab('records');if(!valid())return;for(const [key,s]of Object.entries(states)){s.more.textContent='Mostrar mais resultados';fetchPage(key);}metadata();}
  function search(value){clear();query=String(value||'').trim();if(!query)return;box.hidden=false;run();}
  for(const [key,s]of Object.entries(states)){s.tab.addEventListener('click',()=>openTab(key,true));s.more.addEventListener('click',()=>{s.more.textContent='Mostrar mais resultados';fetchPage(key);});}
  for(const el of [mod,dept,year])el.addEventListener('change',()=>{if(query)run();});
  $('global-search-reset-filters').addEventListener('click',()=>{mod.value=dept.value=year.value='';if(query)run();});
  window.ManariGlobalSearch={search,clear};
})();
