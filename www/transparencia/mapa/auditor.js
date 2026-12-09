(()=>{const R=window.ManariAuditorRegistry,D=window.ManariAuditorData,cfg=window.MANARI_PUBLIC_CONFIG;
 const status=document.getElementById('auditor-status'),displayDate=v=>v?v.split('-').reverse().join('/'):'Não confirmada';
 async function start(){
  if(!R||!D||!cfg){status.textContent='Indicadores indisponíveis; os links continuam acessíveis.';return;}
  let meta=[],failed=false;try{meta=await D.getRows(cfg,'portal_pntp_source_metadata',{select:'criterion_id,source_updated_on,available_years,filter_help,export_help,verified_on,content_status'});}catch{failed=true;}
  const byId=new Map(meta.map(m=>[m.criterion_id,m])),modules=[...new Set(R.filter(r=>r.source==='central').map(r=>r.module))],summaries=new Map();
  // Limit parallel requests; failed data queries never become "zero records".
  for(let i=0;i<modules.length;i+=4)await Promise.all(modules.slice(i,i+4).map(async m=>{try{summaries.set(m,await D.published(cfg,m));}catch{failed=true;}}));
  for(const r of R){const el=document.getElementById('criterio-'+r.id),m=byId.get(r.id),s=summaries.get(r.module),local=r.source==='central';if(!el)continue;
   const set=(k,v)=>{el.querySelector('[data-'+k+']').textContent=v;};
   set('last',displayDate(local?s?.last:m?.source_updated_on));
   set('years',(local?s?.years:m?.available_years)?.join(', ')||'Não confirmados');
   if(local)set('records',s?s.count?s.count+' registro(s) publicado(s) na Central — conteúdo a conferir':'Sem registros publicados na Central — pendência':'Não foi possível consultar os registros');
   else set('records',m?.content_status==='empty'?'Sem registros, conforme conferência do setor':m?.content_status==='available'?'Informação localizada pelo setor — verificar conteúdo':'Conteúdo não confirmado');
   set('how',D.instructions(r,m));set('checked',local?'Indicadores calculados a partir dos registros publicados; não atestam completude.':m?.verified_on?'Conferido pelo setor em '+displayDate(m.verified_on)+' (não é a data de atualização da fonte).':'Metadados da fonte aguardam conferência.');
  }
  status.textContent=failed?'Alguns indicadores não puderam ser consultados. Não confunda falha de consulta com ausência de registros.':'Indicadores carregados. Datas e anos não confirmados permanecem identificados. A presença de registros não certifica atendimento.';
 }
 start().catch(()=>{status.textContent='Não foi possível carregar os indicadores; os links permanecem disponíveis.';});
})();
