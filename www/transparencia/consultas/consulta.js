'use strict';
(function(root){
 const routes=Object.freeze({
 'obras':'obras_publicas','execucao-obras':'obras_medicoes','obras-paralisadas':'obras_paralisadas',
 'emendas':'emendas','emendas-pix':'emendas','pagamentos':'ordem_pagamentos','divida-ativa':'divida_ativa',
 'renuncias':'renuncias_receitas','concursos':'concursos_selecoes','sancionados':'sancionados',
 'classificados':'esic_sigilo','desclassificados':'esic_desclassificadas','relatorio-esic':'esic_relatorios',
 'carta':'carta_servicos','satisfacao':'satisfacao','governo-digital':'governo_digital',
 'unidades-saude':'saude_servicos','regulacao':'saude_filas','medicamentos':'saude_estoques',
 'fundeb':'conselho_fundeb','transporte-escolar':'transporte_escolar','relatorio-ouvidoria':'ouvidoria_relatorios',
 'dados-abertos':'dados_abertos'
 });
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const isPix=r=>[r.data?.transfer_type,r.data?.type].some(v=>/\b(?:pix|transferencia especial)\b/.test(norm(v)));
 const csvCell=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"';
 // Agrupa campos sem alterar a fonte, a pesquisa ou a exportação integral.
 const layouts={
  obras_medicoes:[['Obra / instrumento','data:work','data:contract_number'],['Boletim / item','data:record_type','data:item'],['Referência','data:reference_month','data:reference_date'],['Medido / pago','data:measured','data:paid'],['Quantitativos / preços por item','data:unit','data:contracted_quantity','data:unit_price','data:total','data:executed_quantity'],['Situação','data:status_detail']],
  licitacoes:[['Processo / modalidade','title','data:process_number','data:modality'],['Objeto','data:object'],['Data / exercício','data:opening_date','data:exercise'],['Valores','data:estimated_value','data:homologated_value'],['Situação','data:status_detail']],
  contratos:[['Contrato','data:contract_number','title','data:process_number'],['Contratada','data:supplier','data:document'],['Objeto','data:object'],['Valor','data:amount'],['Vigência','data:start_date','data:end_date'],['Exercício','data:exercise']],
  dispensas_inexigibilidades:[['Processo','title','data:process_number','data:type'],['Contratado','data:supplier'],['Objeto','data:object'],['Valor','data:amount'],['Exercício','data:exercise']],
  atas_srp:[['Ata','data:number','title'],['Objeto','data:object'],['Fornecedor / órgão','data:supplier','data:agency'],['Valor','data:amount'],['Vigência','data:start_date','data:end_date']],
  fiscais_contratos:[['Contrato','data:contract_number','title'],['Fiscal','data:name'],['Designação','data:appointment'],['Período','data:start_date','data:end_date']],
  sancionados:[['Fornecedor','data:supplier','title','data:document'],['Sanção','data:penalty'],['Fundamento','data:legal_basis'],['Período','data:start_date','data:end_date']],
  plano_contratacoes:[['Plano','title','data:exercise'],['Descrição','data:description'],['Aprovação','data:approval_date']],
  ordem_pagamentos:[['Empenho / parcela','data:commitment_number','data:payment_installment'],['Situação / pagamento','data:payment_status','data:date','data:sequence'],['Liquidação / vencimento','data:liquidation_dates'],['Favorecido','data:supplier'],['Valor informado','data:amount'],['Categoria / fonte','data:category','data:source','data:budget_unit']],
  receitas:[['Receita','title','data:category','data:origin','data:species'],['Período','data:exercise','data:month','data:reference_date'],['Previsão atualizada','data:forecast'],['Arrecadado','data:amount']],
  balanco_anual:[['Conta','data:codigo','data:conta'],['Demonstrativo','data:demonstrativo','data:exercicio'],['Saldo','data:valor','data:sinal']],
  receitas_natureza:[['Natureza','data:codigo','data:natureza','data:nivel'],['Classificação','data:categoria','data:origem','data:especie'],['Valores realizados','data:receita_bruta','data:deducao_fundeb','data:outras_deducoes','data:receita_liquida'],['Exercício','data:exercicio']],
  despesas_por_funcao:[['Classificação','data:funcao','data:subfuncao','data:linha_total','data:nivel_agregacao'],['Período','data:exercicio','data:bimestre','data:data_referencia'],['Esfera','data:esfera'],['Dotação','data:dotacao_inicial','data:dotacao_atualizada'],['Execução','data:valor_empenhado','data:valor_liquidado','data:valor_pago']],
  despesas:[['Despesa','title','data:historico','data:function','data:subfunction','data:program'],['Unidade','data:unit','data:unidade_gestora'],['Favorecido','data:supplier','data:document','data:tipo_credor'],['Execução','data:stage','data:amount','data:valor_empenhado','data:valor_liquidado','data:valor_pago'],['Classificação','data:economic_category','data:elemento_despesa','data:funding_source'],['Período','data:exercise','data:reference_date']]
 }
 // Filtros próprios de cada módulo, além dos gerais (ano, mês e pesquisa).
 const moduleFilters={
  obras_medicoes:[['data:record_type','Tipo de registro'],['data:work','Obra'],['data:status_detail','Situação']],
  ordem_pagamentos:[['data:payment_status','Situação do pagamento'],['data:category','Categoria contratual'],['data:source','Fonte de recurso'],['data:budget_unit','Unidade orçamentária']],
  receitas:[['data:category','Categoria econômica'],['data:origin','Origem'],['data:species','Espécie']],
  balanco_anual:[['data:demonstrativo','Demonstrativo']],
  receitas_natureza:[['data:nivel','Nível'],['data:categoria','Categoria econômica'],['data:origem','Origem'],['data:especie','Espécie']],
  despesas_por_funcao:[['data:bimestre','Bimestre'],['data:esfera','Esfera orçamentária'],['data:nivel_agregacao','Nível de agregação'],['data:funcao','Função'],['data:subfuncao','Subfunção']],
  despesas:[['data:stage','Fase'],['data:unidade_gestora','Unidade gestora'],['data:function','Função'],['data:subfunction','Subfunção'],['data:tipo_credor','Tipo de credor'],['data:elemento_despesa','Elemento de despesa'],['data:economic_category','Categoria econômica'],['data:funding_source','Fonte de recursos']]
 };
 // Valores guardados como código e mostrados por extenso.
 const valueLabels={'data:nivel_agregacao':{total:'Total',funcao:'Função',subfuncao:'Subfunção'}};
 const showValue=(key,v)=>valueLabels[key]?.[v]??v;
 // Campos de texto que guardam valores em reais (podem ser negativos).
 const moneyText=new Set(['data:inscritas_rp_nao_processados']);
 const commonFilters=[['data:status_detail','Situação'],['data:modality','Modalidade'],['data:contractor','Empresa'],['data:supplier','Fornecedor'],['data:type','Tipo'],['data:unit','Unidade']];
 function filtersFor(module){const seen=new Set();return [...(moduleFilters[module]||[]),...commonFilters].filter(([key])=>!seen.has(key)&&seen.add(key));}
 // Módulos com milhares de registros por ano carregam um exercício de cada vez (parâmetro ?ano=).
 const byYear=['despesas','ordem_pagamentos'];
 const procurement=['licitacoes','contratos','dispensas_inexigibilidades','atas_srp','plano_contratacoes','fiscais_contratos','sancionados','ordem_pagamentos'];
 const money=v=>Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 // Soma só registros comparáveis: um único exercício e, nas receitas (valores acumulados), uma única data de referência.
 function totals(module,rows){
  if(!['receitas','receitas_natureza','despesas','despesas_por_funcao'].includes(module)||!rows.length)return null;
  if(new Set(rows.map(r=>r.year)).size>1)return {note:'Selecione um ano para ver os totais.'};
  const num=(r,k)=>{const v=Number(r.cells['data:'+k]);return Number.isFinite(v)?v:0;};
  const sum=(list,k)=>Math.round(list.reduce((t,r)=>t+num(r,k),0)*100)/100;
  if(module==='receitas'){
   if(new Set(rows.map(r=>String(r.cells['data:reference_date']||''))).size>1)return {note:'Os valores são acumulados: selecione um mês para ver os totais.'};
   const forecast=sum(rows,'forecast'),amount=sum(rows,'amount');
   return {items:[['Previsão atualizada',forecast],['Arrecadado',amount]],percent:forecast?Math.round(amount/forecast*1000)/10:null};
  }
  if(module==='receitas_natureza'){
   // Soma só o nível de categoria econômica: os demais níveis detalham os mesmos valores.
   const base=rows.filter(r=>r.cells['data:nivel']==='Categoria econômica');
   if(!base.length)return {note:'Os totais aparecem quando o nível de categoria econômica está na seleção.'};
   return {items:[['Receita bruta','receita_bruta'],['Deduções para o Fundeb','deducao_fundeb'],['Outras deduções','outras_deducoes'],['Receita líquida','receita_liquida']].map(([l,k])=>[l,sum(base,k)]),basis:'soma das categorias econômicas'};
  }
  if(module==='despesas_por_funcao'){
   // Soma um só nível: as funções (que já somam suas subfunções) ou, sem elas, as subfunções. Linhas de total nunca entram na soma.
   const level=['funcao','subfuncao'].find(l=>rows.some(r=>r.cells['data:nivel_agregacao']===l));
   if(!level)return {note:'As linhas de total já trazem os valores consolidados.'};
   const base=rows.filter(r=>r.cells['data:nivel_agregacao']===level);
   const items=[['Dotação atualizada','dotacao_atualizada'],['Empenhado','valor_empenhado'],['Liquidado','valor_liquidado']].map(([l,k])=>[l,sum(base,k)]);
   if(base.some(r=>hasValue(r.cells['data:valor_pago'])))items.push(['Pago',sum(base,'valor_pago')]);
   return {items,basis:level==='funcao'?'soma das funções':'soma das subfunções'};
  }
  // Despesas por empenho: cada registro traz os três valores; soma cada coluna.
  if(rows.some(r=>hasValue(r.cells['data:valor_empenhado'])))return {items:[['Empenhado','valor_empenhado'],['Liquidado','valor_liquidado'],['Pago','valor_pago']].map(([l,k])=>[l,sum(rows,k)])};
  const stages=[['Empenhada',/empenh/],['Liquidada',/liquid/],['Paga',/pag/]];
  return {items:stages.map(([label,re])=>[label,sum(rows.filter(r=>re.test(norm(r.cells['data:stage']))),'amount')]).filter(([,v])=>v)};
 };
 const hasValue=v=>v!==null&&v!==undefined&&String(v).trim()!=='';
 function presentationGroups(module,cols){
  const byKey=new Map(cols.map(c=>[c.key,c]));
  const explicit=layouts[module];
  if(explicit){
   const groups=explicit.map(([label,...keys])=>({label,cols:keys.map(k=>byKey.get(k)).filter(Boolean)})).filter(g=>g.cols.length);
   if(groups.length>1)return groups;
  }
  const important=cols.filter(c=>!c.link&&!['summary','published','updated','origin'].includes(c.key)&&!c.key.startsWith('data:_')&&!/documents|amendments/.test(c.key));
  return (important.length?important:cols.filter(c=>!c.link)).slice(0,6).map(c=>({label:c.label,cols:[c]}));
 }
 function dateKey(r){return String(r.data?._reference_date||r.data?.reference_date||r.data?.data_referencia||r.data?.opening_date||r.data?.date||r.data?.data||r.data?.competence||r.data?.start_date||r.published_at||'').slice(0,10);}
 function yearKey(r){return String(r.data?.exercise||r.data?.exercicio||r.data?.year||dateKey(r).slice(0,4));}
 function recordOrder(module,a,b){
  if(module==='obras_medicoes')return b.year.localeCompare(a.year)||String(a.cells['data:work']||'').localeCompare(String(b.cells['data:work']||''),'pt-BR')||String(a.date||'9999').localeCompare(String(b.date||'9999'))||String(a.cells['data:item']||'').localeCompare(String(b.cells['data:item']||''),'pt-BR',{numeric:true});
  if(module==='ordem_pagamentos')return b.year.localeCompare(a.year)||String(a.cells['data:date']||'9999-12-31').localeCompare(String(b.cells['data:date']||'9999-12-31'))||String(a.cells['data:commitment_number']||'').localeCompare(String(b.cells['data:commitment_number']||''),'pt-BR',{numeric:true})||String(a.cells['data:payment_installment']||'').localeCompare(String(b.cells['data:payment_installment']||''),'pt-BR',{numeric:true});
  if(module==='balanco_anual')return b.year.localeCompare(a.year)||String(a.cells['data:demonstrativo']||'').localeCompare(String(b.cells['data:demonstrativo']||''),'pt-BR')||String(a.cells['data:codigo']||'').localeCompare(String(b.cells['data:codigo']||''),'pt-BR',{numeric:true});
  if(module==='receitas_natureza')return b.year.localeCompare(a.year)||String(a.cells['data:codigo']||'').localeCompare(String(b.cells['data:codigo']||''),'pt-BR',{numeric:true});
  if(module==='despesas_por_funcao')return b.year.localeCompare(a.year)||String(a.cells['data:esfera']||'').localeCompare(String(b.cells['data:esfera']||''),'pt-BR')||Number(a.cells['data:ordem_no_demonstrativo']||0)-Number(b.cells['data:ordem_no_demonstrativo']||0);
  const key=module==='contratos'?'data:contract_number':module==='licitacoes'?'title':null;
  if(!key)return 0;
  const number=r=>String(r.cells[key]||r.cells['data:process_number']||'').match(/(\d+)\s*\/\s*\d{4}/)?.[1];
  const x=number(a),y=number(b);
  return b.year.localeCompare(a.year,'pt-BR',{numeric:true})||(x&&y?Number(x)-Number(y):x?-1:y?1:0)||String(a.cells[key]||'').localeCompare(String(b.cells[key]||''),'pt-BR',{numeric:true});
 }
 const duplicateSummary=(cells,all)=>hasValue(cells.summary)&&all.some(c=>c.key.startsWith('data:')&&hasValue(cells[c.key])&&norm(cells[c.key])===norm(cells.summary));
 const api={routes,isPix,csvCell,presentationGroups,dateKey,yearKey,recordOrder,duplicateSummary,filtersFor,totals,showValue};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 const doc=root.document,byId=id=>doc.getElementById(id);
 const slug=location.pathname.replace(/\/index\.html$/,'/').split('/').filter(Boolean).pop();
 const generic=doc.documentElement.dataset.consulta==='modulo',asked=new URLSearchParams(location.search).get('modulo')||'';
 const requested=new URLSearchParams(location.search).get('registro')||'', exactRecord=generic&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requested)?requested:null;
 const chosen=generic?(/^[a-z][a-z0-9_]{1,50}$/.test(asked)?asked:null):routes[slug], scriptBase=new URL('../../',doc.currentScript.src);
 const head=doc.querySelector('thead tr'),body=doc.querySelector('tbody');
 const legacyColumns=[...head.querySelectorAll('th')].map(th=>({key:'legacy:'+th.textContent,label:th.textContent,link:th.textContent==='Documento'}));
 let columns=[],groups=[],records=[],filtered=[],warnings=[],extra=[];
 const statementFields=[['_statement','Declaração de não ocorrência'],['_period','Período da declaração'],['_justification','Justificativa oficial'],['_authority','Autoridade responsável'],['_reference_date','Data da declaração']];
 function safeLink(value){try{const u=new URL(value,location.href);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}}
 function linkTo(href,label){
  const a=doc.createElement('a');a.href=href;a.textContent=label;a.rel='noopener noreferrer';a.target='_blank';return a;
 }
 // URLs já publicadas nos campos de documentos/aditivos tornam-se clicáveis;
 // todo texto original permanece visível, inclusive quando não há URL.
 function appendDocumentText(node,value){
  const text=String(value),pattern=/https?:\/\/[^\s<>"']+/gi;let offset=0;
  for(const match of text.matchAll(pattern)){
   node.append(text.slice(offset,match.index));
   const url=match[0].replace(/[.,;:)\]]+$/,'');const href=safeLink(url);
   node.append(href?linkTo(href,url):url,match[0].slice(url.length));offset=match.index+match[0].length;
  }
  node.append(text.slice(offset));
 }
 function putValue(node,col,value){
  if(!hasValue(value)){node.textContent='—';return;}
  const v=String(value);
  if(col.link){const href=safeLink(v);if(href)node.append(linkTo(href,col.key==='source'?'Fonte oficial':'Abrir documento'));else node.textContent='Link inválido';}
  else if(col.type==='date'&&/^\d{4}-\d{2}-\d{2}$/.test(v))node.textContent=v.split('-').reverse().join('/');
  else if(col.key==='data:progress'&&Number.isFinite(Number(v))){const bar=doc.createElement('progress');bar.max=100;bar.value=Number(v);bar.setAttribute('aria-label','Percentual executado');node.append(bar,' '+Number(v).toLocaleString('pt-BR')+'%');}
  else if((col.type==='currency'||moneyText.has(col.key))&&v.trim()!==''&&Number.isFinite(Number(v)))node.textContent=Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  else if(/(?:documents|amendments)$/.test(col.key))appendDocumentText(node,v);
  else if(col.key==='data:status_detail'){
   const badge=doc.createElement('span'),status=norm(v);
   badge.className='consult-status '+(/homologad|vigente|concluid|encerrad/.test(status)&&!/nao |revog|cancel/.test(status)?'is-positive':/suspens|andamento|abert|pendent/.test(status)?'is-pending':/revog|cancel|desert|fracass|rescind/.test(status)?'is-negative':'');
   badge.textContent=v;node.append(badge);
  }else node.textContent=showValue(col.key,v);
 }
 const PAGE=100;let shown=0,renderTimer=0,lazy=[];
 // Monta os detalhes só quando o cidadão abre a linha: módulos grandes (despesas) têm milhares de registros.
 function fillDetail(cell,r){
   const fields=doc.createElement('dl');fields.className='consult-fields';
   for(const col of columns){
    if(!hasValue(r.cells[col.key])||(col.key==='summary'&&duplicateSummary(r.cells,columns)))continue;
    const pair=doc.createElement('div');pair.className='consult-field';
    if(col.type==='textarea'||col.key==='summary'||col.link)pair.classList.add('consult-field-wide');
    const dt=doc.createElement('dt');dt.textContent=col.label;const dd=doc.createElement('dd');putValue(dd,col,r.cells[col.key]);pair.append(dt,dd);fields.append(pair);
   }
   cell.append(fields);
 }
 function addRow(r,index){
   const tr=body.insertRow();tr.className='consult-record';
   for(const group of groups){
    const td=tr.insertCell();td.dataset.label=group.label;
    if(group.cols.some(c=>c.key==='data:object'||c.key==='data:description'))td.classList.add('consult-object');
    const values=group.cols.filter(c=>hasValue(r.cells[c.key])&&!(chosen==='contratos'&&c.key==='title'&&hasValue(r.cells['data:contract_number']))&&!(c.key==='data:amount'&&hasValue(r.cells['data:valor_empenhado'])));
    if(!values.length){td.textContent='—';continue;}
    for(const col of values){
     const item=doc.createElement('div');item.className='consult-value';
     if(group.cols.length>1&&col.key!=='title'){
      const label=doc.createElement('small');label.textContent=col.label;item.append(label);
     }
     const value=doc.createElement(col.key==='title'?'strong':'span');
     putValue(value,col,r.cells[col.key]);item.append(value);td.append(item);
    }
   }
   const actions=tr.insertCell();actions.className='consult-row-actions';actions.dataset.label='Documentos e detalhes';
   const detail=body.insertRow();detail.className='consult-detail';detail.id='consulta-detalhe-'+index;detail.hidden=true;
   const cell=detail.insertCell();cell.colSpan=groups.length+1;lazy.push([cell,r]);
   const button=doc.createElement('button');button.type='button';button.className='consult-details-button';const closedLabel=chosen==='contratos'&&hasValue(r.cells['data:amendments'])?'Detalhes e aditivos':'Ver detalhes';button.textContent=closedLabel;button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',detail.id);
   button.onclick=()=>{if(!cell.childNodes.length)fillDetail(cell,r);detail.hidden=!detail.hidden;button.setAttribute('aria-expanded',String(!detail.hidden));button.textContent=detail.hidden?closedLabel:'Fechar detalhes';};
   actions.append(button);
   for(const col of columns.filter(c=>c.link&&hasValue(r.cells[c.key]))){const href=safeLink(r.cells[col.key]);if(href)actions.append(linkTo(href,col.key==='source'?'Fonte oficial':'Documento'));}
 }
 function showMore(limit){
  const end=Math.min(filtered.length,limit);for(let i=shown;i<end;i++)addRow(filtered[i],i);shown=end;
  let more=byId('consult-more');
  if(shown<filtered.length){
   if(!more){more=doc.createElement('button');more.type='button';more.id='consult-more';more.className='consult-more';more.onclick=()=>showMore(shown+PAGE);head.closest('table').parentElement.after(more);}
   more.hidden=false;more.textContent='Mostrar mais '+Math.min(PAGE,filtered.length-shown)+' (exibindo '+shown+' de '+filtered.length+')';
  }else if(more)more.hidden=true;
 }
 function render(){
  const query=norm(byId('query').value);
  filtered=records.filter(r=>(!byId('year').value||r.year===byId('year').value)&&(!byId('month').value||r.date.slice(5,7)===byId('month').value)&&extra.every(x=>!x.select.value||norm(r.cells[x.key])===norm(x.select.value))&&columns.some(c=>norm(r.cells[c.key]).includes(query))).sort((a,b)=>recordOrder(chosen,a,b));
  body.replaceChildren();shown=0;lazy=[];showMore(PAGE);
  const msg=records.length?filtered.length+' registro(s) encontrado(s).':warnings.length?'Não foi possível confirmar todos os dados da consulta.':exactRecord?'Registro público não localizado ou indisponível.':'Aguardando publicação dos dados oficiais pelo setor responsável. A ausência de registros não comprova inexistência.';
  byId('status').textContent=msg+(warnings.length?' '+warnings.join(' '):'');
  byId('csv').disabled=byId('pdf').disabled=!filtered.length;
  showTotals();
 }
 byId('csv').onclick=()=>{
  const rows=[columns.map(c=>c.label),...filtered.map(r=>columns.map(c=>r.cells[c.key]))];
  const url=URL.createObjectURL(new Blob(['\ufeff',rows.map(r=>r.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=doc.createElement('a');a.href=url;a.download=(generic?chosen:slug)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 // A impressão inclui até 1.000 registros filtrados; para mais, o CSV traz todos.
 byId('pdf').onclick=()=>{if(shown<filtered.length&&filtered.length<=1000)showMore(filtered.length);for(const [cell,r] of lazy)if(!cell.childNodes.length)fillDetail(cell,r);root.print();};
 function showTotals(){
  let box=byId('consult-totals');const t=totals(chosen,filtered);
  if(!t){if(box)box.hidden=true;return;}
  if(!box){box=doc.createElement('p');box.id='consult-totals';box.className='consult-totals';box.setAttribute('aria-live','polite');byId('status').after(box);}
  box.hidden=false;
  if(t.note){box.textContent=t.note;return;}
  box.textContent='Totais dos registros filtrados'+(t.basis?' ('+t.basis+')':'')+': '+(t.items.length?t.items.map(([l,v])=>l+' '+money(v)).join(' · '):'sem valores informados')+(t.percent!=null?' ('+t.percent.toLocaleString('pt-BR')+'% da previsão)':'')+'.';
 }
 function loadRuntime(){if(root.MANARI_PUBLIC_CONFIG)return Promise.resolve();return new Promise((resolve,reject)=>{const s=doc.createElement('script');s.src=new URL('portal-runtime.js',scriptBase).href;s.onload=resolve;s.onerror=reject;doc.head.append(s);});}
 async function getRows(table,params,withTotal){
  const cfg=root.MANARI_PUBLIC_CONFIG;if(!cfg?.supabaseUrl||!cfg?.supabaseAnonKey)throw Error('Configuração pública indisponível');
  const url=new URL(cfg.supabaseUrl+'/rest/v1/'+table);for(const [k,v]of Object.entries(params))url.searchParams.set(k,v);
  const headers={apikey:cfg.supabaseAnonKey};if(withTotal)headers.Prefer='count=exact';
  const r=await fetch(url,{headers,cache:'no-store'});if(!r.ok)throw Error('Falha na consulta');
  const data=await r.json();if(!Array.isArray(data))throw Error('Resposta inválida');
  if(!withTotal)return data;
  const total=Number(String(r.headers.get('content-range')||'').split('/')[1]);return {rows:data,total:Number.isFinite(total)?total:NaN};
 }
 async function loadPublished(){
  if(!chosen)throw Error('Consulta sem módulo vinculado');
  await loadRuntime();
  const schemas=await getRows('portal_module_schemas',{select:'module,title,description,fields,allows_statement',module:'eq.'+chosen,active:'eq.true',limit:'1'});
  const schema=schemas[0];if(!schema||!Array.isArray(schema.fields))throw Error('Módulo indisponível');
  if(generic){doc.querySelector('h1').textContent=schema.title;doc.title=schema.title+' | Portal da Transparência de Manari';byId('module-description').textContent=schema.description||'';}
  if(generic&&procurement.includes(chosen)){
   const nav=doc.createElement('nav');nav.className='consult-related';nav.setAttribute('aria-label','Licitações e contratos');
   const related=[['licitacoes','Licitações'],['contratos','Contratos'],['dispensas_inexigibilidades','Dispensas e inexigibilidades'],['atas_srp','Atas'],['plano_contratacoes','Plano anual'],['fiscais_contratos','Fiscais'],['sancionados','Sanções'],['ordem_pagamentos','Ordem de pagamentos']];
   for(const [key,label] of related){const a=doc.createElement('a');a.href='/transparencia/publicacoes/?modulo='+key;a.textContent=label;if(key===chosen)a.setAttribute('aria-current','page');nav.append(a);}
   byId('module-description').after(nav);
  }
  // Primeira página informa o total; as demais são pedidas em paralelo (módulos grandes, como despesas, têm milhares de registros).
  let years=null,year=null;
  if(byYear.includes(chosen)&&!exactRecord){
   const now=new Date().getFullYear(),list=[];for(let y=now;y>=2013;y--)list.push(y);
   const counts=await Promise.all(list.map(y=>getRows('portal_records',{select:'id',module:'eq.'+chosen,status:'eq.published','data->>exercise':'eq.'+y,limit:'1'}).then(r=>r.length?y:null,()=>null)));
   years=counts.filter(Boolean).map(String);
   const wanted=new URLSearchParams(location.search).get('ano');year=years.includes(wanted)?wanted:(years[0]||null);
  }
  const page=offset=>({select:'id,title,summary,data,file_url,source_url,published_at,updated_at',module:'eq.'+chosen,status:'eq.published',...(exactRecord?{id:'eq.'+exactRecord}:{}),...(year?{'data->>exercise':'eq.'+year}:{}),order:'published_at.desc,id.asc',limit:'1000',offset:String(offset)});
  const first=await getRows('portal_records',page(0),true);
  const list=[...first.rows];
  if(first.rows.length===1000){
   const total=Number.isFinite(first.total)?first.total:null;
   if(total!==null){
    if(total>50000)throw Error('Limite de consulta excedido');
    const offsets=[];for(let o=1000;o<total;o+=1000)offsets.push(o);
    const parts=new Array(offsets.length);let next=0;
    await Promise.all(Array.from({length:Math.min(4,offsets.length)},async()=>{while(next<offsets.length){const i=next++;parts[i]=await getRows('portal_records',page(offsets[i]));}}));
    for(const part of parts)list.push(...part);
   }else{
    for(let offset=1000;;offset+=1000){const part=await getRows('portal_records',page(offset));list.push(...part);if(part.length<1000)break;if(offset>=49000)throw Error('Limite de consulta excedido');}
   }
  }
  const rows=slug==='emendas-pix'?list.filter(isPix):list;
  const cols=[{key:'title',label:'Título'},{key:'summary',label:'Resumo'},...schema.fields.map(f=>({key:'data:'+f.key,label:f.label,type:f.type})),...(schema.allows_statement?statementFields.map(([k,label])=>({key:'data:'+k,label})):[]),{key:'published',label:'Publicado em'},{key:'updated',label:'Atualizado em'},{key:'file',label:'Documento',link:true},{key:'source',label:'Fonte oficial',link:true}];
  return {years,year,cols,rows:rows.map(r=>({date:chosen==='obras_medicoes'?String(r.data?.reference_date||r.data?.reference_month||''):chosen==='ordem_pagamentos'?String(r.data?.date||''):dateKey(r),year:chosen==='obras_medicoes'?String(r.data?.reference_date||r.data?.reference_month||'').slice(0,4)||yearKey(r):yearKey(r),updated:r.updated_at||r.published_at||'',cells:{title:r.title,summary:r.summary,published:r.published_at,updated:r.updated_at,file:r.file_url,source:r.source_url,...Object.fromEntries([...schema.fields.map(f=>f.key),...(schema.allows_statement?statementFields.map(f=>f[0]):[])].map(k=>['data:'+k,r.data?.[k]??'']))}}))};
 }
 async function load(){
  const [legacy,live]=await Promise.allSettled([
   generic?Promise.resolve({registros:[]}):fetch('./dados.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}),
   loadPublished()
  ]);
  let onlyYears=null,currentYear=null;
  if(live.status==='fulfilled'){columns=live.value.cols;records=live.value.rows;onlyYears=live.value.years;currentYear=live.value.year;}else warnings.push('Falha ao consultar as publicações do banco; tente atualizar.');
  if(legacy.status==='fulfilled'&&Array.isArray(legacy.value.registros)){
   const old=legacy.value.registros;
   if(old.length){
    columns=[{key:'origin',label:'Origem'},...columns,...legacyColumns];
    records=records.map(r=>({...r,cells:{...r.cells,origin:'Gestão do portal'}}));
    records.push(...old.map(r=>({date:String(r.Data||''),year:String(r.Data||'').slice(0,4),updated:legacy.value.atualizado||'',cells:{origin:'Base local histórica',...Object.fromEntries(legacyColumns.map(c=>[c.key,r[c.label]]))}})));
   }
  }else warnings.push('Não foi possível verificar a base local histórica.');
  if(exactRecord){const all=doc.createElement('a');all.href='/transparencia/publicacoes/?modulo='+encodeURIComponent(chosen);all.textContent='Ver todos os registros desta área';byId('status').after(all);}
  if(!columns.length)columns=legacyColumns;
  groups=presentationGroups(chosen,columns);
  head.replaceChildren(...[...groups.map(g=>g.label),'Documentos e detalhes'].map(label=>{const th=doc.createElement('th');th.scope='col';th.textContent=label;return th;}));
  head.closest('table').setAttribute('aria-label','Resultados da consulta pública');
  head.closest('table').dataset.module=chosen||'';
  const latest=records.reduce((d,r)=>r.updated>d?r.updated:d,'');
  byId('updated').textContent='Última atualização dos registros desta consulta: '+(latest?latest.slice(0,10):'não confirmada');
  if(onlyYears){
   // Um exercício por vez: trocar o ano recarrega a consulta com ?ano=.
   const sel=byId('year');sel.replaceChildren(...onlyYears.map(y=>new Option(y,y)));if(currentYear)sel.value=currentYear;
   sel.addEventListener('change',e=>{e.stopPropagation();const u=new URL(location.href);u.searchParams.set('ano',sel.value);location.href=u.href;});
  }else for(const y of [...new Set(records.map(r=>r.year).filter(y=>/^\d{4}$/.test(y)))].sort().reverse())byId('year').add(new Option(y,y));
  for(let m=1;m<=12;m++){const month=String(m).padStart(2,'0');byId('month').add(new Option(month,month));}
  for(const [key,label] of filtersFor(chosen)){
   if(!columns.some(c=>c.key===key))continue;
   const values=[...new Map(records.map(r=>String(r.cells[key]??'').trim()).filter(Boolean).map(v=>[norm(v),v])).values()].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));if(values.length<2)continue;
   const wrap=doc.createElement('label'),select=doc.createElement('select');wrap.append(label+' ',select);select.add(new Option('Todos',''));for(const v of values)select.add(new Option(showValue(key,v),v));
   doc.querySelector('form.filters').append(wrap);extra.push({key,select});
  }
  // Links prontos (ex.: guia do auditor): ?filtro_elemento_despesa=Diárias - Civil e ?busca=texto.
  const urlParams=new URLSearchParams(location.search);
  for(const x of extra){const v=urlParams.get('filtro_'+x.key.replace(/^data:/,''));if(v){const opt=[...x.select.options].find(o=>o.value&&norm(o.value)===norm(v));if(opt)x.select.value=opt.value;}}
  if(urlParams.get('busca'))byId('query').value=urlParams.get('busca').slice(0,100);
  const clear=doc.createElement('button');clear.type='button';clear.className='consult-clear';clear.textContent='Limpar filtros';clear.onclick=()=>{doc.querySelector('form.filters').reset();if(onlyYears&&currentYear)byId('year').value=currentYear;render();};doc.querySelector('form.filters').append(clear);
  doc.querySelector('form.filters').oninput=()=>{clearTimeout(renderTimer);renderTimer=setTimeout(render,250);};doc.querySelector('form.filters').onsubmit=e=>{e.preventDefault();render();};render();
 }
 if(!generic||chosen)load().catch(()=>{byId('status').textContent='Falha ao carregar os dados. Atualize a página para tentar novamente.';});
})(typeof window!=='undefined'?window:globalThis);
