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
 const api={routes,isPix,csvCell};
 if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
 const doc=root.document,byId=id=>doc.getElementById(id);
 const slug=location.pathname.replace(/\/index\.html$/,'/').split('/').filter(Boolean).pop();
 const generic=doc.documentElement.dataset.consulta==='modulo',asked=new URLSearchParams(location.search).get('modulo')||'';
 const chosen=generic?(/^[a-z][a-z0-9_]{1,50}$/.test(asked)?asked:null):routes[slug], scriptBase=new URL('../../',doc.currentScript.src);
 const head=doc.querySelector('thead tr'),body=doc.querySelector('tbody');
 const legacyColumns=[...head.querySelectorAll('th')].map(th=>({key:'legacy:'+th.textContent,label:th.textContent,link:th.textContent==='Documento'}));
 let columns=[],records=[],filtered=[],warnings=[],extra=[];
 const statementFields=[['_statement','Declaração de não ocorrência'],['_period','Período da declaração'],['_justification','Justificativa oficial'],['_authority','Autoridade responsável'],['_reference_date','Data da declaração']];
 function dateKey(r){return String(r.data?._reference_date||r.data?.reference_date||r.data?.date||r.data?.data||r.data?.competence||r.data?.start_date||r.published_at||'').slice(0,10);}
 function yearKey(r){return String(r.data?.exercise||r.data?.year||dateKey(r).slice(0,4));}
 function safeLink(value){try{const u=new URL(value,location.href);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}}
 function render(){
  const query=norm(byId('query').value);
  filtered=records.filter(r=>(!byId('year').value||r.year===byId('year').value)&&(!byId('month').value||r.date.slice(5,7)===byId('month').value)&&extra.every(x=>!x.select.value||norm(r.cells[x.key])===norm(x.select.value))&&columns.some(c=>norm(r.cells[c.key]).includes(query)));
  body.replaceChildren();
  for(const r of filtered){
   const tr=body.insertRow();
   for(const col of columns){
    const td=tr.insertCell(),v=r.cells[col.key]??'';
    if(col.link&&v){const href=safeLink(v);if(href){const a=doc.createElement('a');a.href=href;a.textContent='Abrir documento / fonte';a.rel='noopener';td.append(a);}else td.textContent='Link inválido';}
    else if(col.type==='date'&&/^\d{4}-\d{2}-\d{2}$/.test(v))td.textContent=v.split('-').reverse().join('/');
    else if(col.key==='data:progress'&&v!==''&&Number.isFinite(Number(v))){const bar=doc.createElement('progress');bar.max=100;bar.value=Number(v);bar.setAttribute('aria-label','Percentual executado');td.append(bar,' '+Number(v).toLocaleString('pt-BR')+'%');}
    else if(col.type==='currency'&&v!==''&&Number.isFinite(Number(v)))td.textContent=Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
    else td.textContent=String(v);
   }
  }
  const msg=records.length?filtered.length+' registro(s) encontrado(s).':warnings.length?'Não foi possível confirmar todos os dados da consulta.':'Aguardando publicação dos dados oficiais pelo setor responsável. A ausência de registros não comprova inexistência.';
  byId('status').textContent=msg+(warnings.length?' '+warnings.join(' '):'');
  byId('csv').disabled=byId('pdf').disabled=!filtered.length;
 }
 byId('csv').onclick=()=>{
  const rows=[columns.map(c=>c.label),...filtered.map(r=>columns.map(c=>r.cells[c.key]))];
  const url=URL.createObjectURL(new Blob(['\ufeff',rows.map(r=>r.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=doc.createElement('a');a.href=url;a.download=(generic?chosen:slug)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 byId('pdf').onclick=()=>root.print();
 function loadRuntime(){if(root.MANARI_PUBLIC_CONFIG)return Promise.resolve();return new Promise((resolve,reject)=>{const s=doc.createElement('script');s.src=new URL('portal-runtime.js',scriptBase).href;s.onload=resolve;s.onerror=reject;doc.head.append(s);});}
 async function getRows(table,params){
  const cfg=root.MANARI_PUBLIC_CONFIG;if(!cfg?.supabaseUrl||!cfg?.supabaseAnonKey)throw Error('Configuração pública indisponível');
  const url=new URL(cfg.supabaseUrl+'/rest/v1/'+table);for(const [k,v]of Object.entries(params))url.searchParams.set(k,v);
  const r=await fetch(url,{headers:{apikey:cfg.supabaseAnonKey},cache:'no-store'});if(!r.ok)throw Error('Falha na consulta');
  const data=await r.json();if(!Array.isArray(data))throw Error('Resposta inválida');return data;
 }
 async function loadPublished(){
  if(!chosen)throw Error('Consulta sem módulo vinculado');
  await loadRuntime();
  const schemas=await getRows('portal_module_schemas',{select:'module,title,description,fields,allows_statement',module:'eq.'+chosen,active:'eq.true',limit:'1'});
  const schema=schemas[0];if(!schema||!Array.isArray(schema.fields))throw Error('Módulo indisponível');
  if(generic){doc.querySelector('h1').textContent=schema.title;doc.title=schema.title+' | Portal da Transparência de Manari';byId('module-description').textContent=schema.description||'';}
  const list=[];
  for(let offset=0;;offset+=1000){
   const part=await getRows('portal_records',{select:'id,title,summary,data,file_url,source_url,published_at,updated_at',module:'eq.'+chosen,status:'eq.published',order:'published_at.desc,id.asc',limit:'1000',offset:String(offset)});
   list.push(...part);if(part.length<1000)break;if(offset>=49000)throw Error('Limite de consulta excedido');
  }
  const rows=slug==='emendas-pix'?list.filter(isPix):list;
  const cols=[{key:'title',label:'Título'},{key:'summary',label:'Resumo'},...schema.fields.map(f=>({key:'data:'+f.key,label:f.label,type:f.type})),...(schema.allows_statement?statementFields.map(([k,label])=>({key:'data:'+k,label})):[]),{key:'published',label:'Publicado em'},{key:'updated',label:'Atualizado em'},{key:'file',label:'Documento',link:true},{key:'source',label:'Fonte oficial',link:true}];
  return {cols,rows:rows.map(r=>({date:dateKey(r),year:yearKey(r),updated:r.updated_at||r.published_at||'',cells:{title:r.title,summary:r.summary,published:r.published_at,updated:r.updated_at,file:r.file_url,source:r.source_url,...Object.fromEntries([...schema.fields.map(f=>f.key),...(schema.allows_statement?statementFields.map(f=>f[0]):[])].map(k=>['data:'+k,r.data?.[k]??'']))}}))};
 }
 async function load(){
  const [legacy,live]=await Promise.allSettled([
   generic?Promise.resolve({registros:[]}):fetch('./dados.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}),
   loadPublished()
  ]);
  if(live.status==='fulfilled'){columns=live.value.cols;records=live.value.rows;}else warnings.push('Falha ao consultar as publicações do banco; tente atualizar.');
  if(legacy.status==='fulfilled'&&Array.isArray(legacy.value.registros)){
   const old=legacy.value.registros;
   if(old.length){
    columns=[{key:'origin',label:'Origem'},...columns,...legacyColumns];
    records=records.map(r=>({...r,cells:{...r.cells,origin:'Gestão do portal'}}));
    records.push(...old.map(r=>({date:String(r.Data||''),year:String(r.Data||'').slice(0,4),updated:legacy.value.atualizado||'',cells:{origin:'Base local histórica',...Object.fromEntries(legacyColumns.map(c=>[c.key,r[c.label]]))}})));
   }
  }else warnings.push('Não foi possível verificar a base local histórica.');
  if(!columns.length)columns=legacyColumns;
  head.replaceChildren(...columns.map(c=>{const th=doc.createElement('th');th.scope='col';th.textContent=c.label;return th;}));
  const latest=records.reduce((d,r)=>r.updated>d?r.updated:d,'');
  byId('updated').textContent='Última atualização dos registros desta consulta: '+(latest?latest.slice(0,10):'não confirmada');
  for(const y of [...new Set(records.map(r=>r.year).filter(y=>/^\d{4}$/.test(y)))].sort().reverse())byId('year').add(new Option(y,y));
  for(let m=1;m<=12;m++){const month=String(m).padStart(2,'0');byId('month').add(new Option(month,month));}
  for(const [key,label] of [['data:status_detail','Situação'],['data:contractor','Empresa'],['data:supplier','Fornecedor'],['data:type','Tipo'],['data:unit','Unidade']]){
   if(!columns.some(c=>c.key===key))continue;
   const values=[...new Map(records.map(r=>String(r.cells[key]??'').trim()).filter(Boolean).map(v=>[norm(v),v])).values()].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));if(values.length<2)continue;
   const wrap=doc.createElement('label'),select=doc.createElement('select');wrap.append(label+' ',select);select.add(new Option('Todos',''));for(const v of values)select.add(new Option(v,v));
   doc.querySelector('form').append(wrap);extra.push({key,select});
  }
  doc.querySelector('form').oninput=render;doc.querySelector('form').onsubmit=e=>{e.preventDefault();render();};render();
 }
 if(!generic||chosen)load().catch(()=>{byId('status').textContent='Falha ao carregar os dados. Atualize a página para tentar novamente.';});
})(typeof window!=='undefined'?window:globalThis);
