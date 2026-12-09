(function(root){
 const year=v=>/^(19|20)\d{2}$/.test(String(v??''))?String(v):null;
 const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(v)&&Number.isFinite(Date.parse(v))?v.slice(0,10):null;
 function recordYears(r){
  const d=r.data||{},ys=new Set();
  for(const k of ['exercise','year']){const y=year(d[k]);if(y)ys.add(y);}
  if(!ys.size)for(const k of ['reference_date','_reference_date','date','data','competence','start_date','end_date']){const v=String(d[k]||'');if(/^\d{4}-\d{2}/.test(v)){const y=year(v.slice(0,4));if(y)ys.add(y);}}
  // Never infer the financial year from the date a record was uploaded.
  return [...ys];
 }
 function summarize(rows){
  const dates=rows.map(r=>date(r.updated_at)||date(r.published_at)).filter(Boolean).sort();
  return {count:rows.length,last:dates.at(-1)||null,years:[...new Set(rows.flatMap(recordYears))].sort()};
 }
 async function getRows(cfg,table,params,fetcher=fetch){
  const u=new URL(cfg.supabaseUrl+'/rest/v1/'+table);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);
  const r=await fetcher(u,{headers:{apikey:cfg.supabaseAnonKey},cache:'no-store'});if(!r.ok)throw Error('Consulta indisponível: '+table+' ('+r.status+')');
  const rows=await r.json();if(!Array.isArray(rows))throw Error('Resposta inválida');return rows;
 }
 async function published(cfg,module,fetcher=fetch){
  const rows=[];for(let offset=0;offset<50000;offset+=1000){const chunk=await getRows(cfg,'portal_records',{select:'id,data,published_at,updated_at',module:'eq.'+module,status:'eq.published',order:'id.asc',limit:'1000',offset:String(offset)},fetcher);rows.push(...chunk);if(chunk.length<1000)return summarize(rows);}
  throw Error('Limite de consulta excedido');
 }
 function instructions(r,meta){
  const filter=r.aspects.filters==='Não se aplica'?'Filtro: não se aplica na matriz.':r.source==='central'?'Filtro: selecione Ano/Mês ou pesquise por assunto.':'Filtro: '+(meta?.filter_help||'aguardando conferência na fonte.');
  const exp=r.aspects.export==='Não se aplica'?'Exportação: não se aplica na matriz.':r.source==='central'?'Exportação: use Exportar CSV com resultados; PDF é impressão.':'Exportação: '+(meta?.export_help||'aguardando conferência do formato disponível.');
  return filter+' '+exp;
 }
 const api={year,date,recordYears,summarize,getRows,published,instructions};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ManariAuditorData=api;
})(typeof window!=='undefined'?window:globalThis);
