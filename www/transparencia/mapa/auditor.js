(()=>{const R=window.ManariAuditorRegistry,D=window.ManariAuditorData,cfg=window.MANARI_PUBLIC_CONFIG;
 async function start(){
  if(!R||!D||!cfg)return;
  let meta=[];try{meta=await D.getRows(cfg,'portal_pntp_source_metadata',{select:'criterion_id,source_updated_on,available_years,filter_help,export_help'});}catch{}
  const byId=new Map(meta.map(m=>[m.criterion_id,m])),modules=[...new Set(R.filter(r=>r.source==='central').map(r=>r.module))],summaries=new Map();
  for(let i=0;i<modules.length;i+=4)await Promise.all(modules.slice(i,i+4).map(async m=>{try{summaries.set(m,await D.published(cfg,m));}catch{}}));
  for(const r of R){
   const el=document.getElementById('criterio-'+r.id);if(!el)continue;
   const fields=D.publicFields(r,byId.get(r.id),summaries.get(r.module));
   const last=el.querySelector('[data-last]'),years=el.querySelector('[data-years]'),how=el.querySelector('[data-how]');
   last.textContent=fields.last?fields.last.split('-').reverse().join('/'):'';
   years.textContent=fields.years.join(', ');
   last.parentElement.hidden=!fields.last;years.parentElement.hidden=!fields.years.length;
   el.querySelector('.auditor-meta').hidden=!fields.last&&!fields.years.length;
   how.textContent=fields.how;how.hidden=!fields.how;
  }
 }
 start().catch(()=>{});
})();
