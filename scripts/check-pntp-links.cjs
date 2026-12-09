'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../www/portal-auditor-registry.js'),D=require('../www/portal-auditor-data.js');
const BASE='https://www.manari.pe.gov.br/';
const HOSTS=new Set(['www.manari.pe.gov.br','manari.pe.gov.br','w3d.app.br','www.municipioonline.com.br','municipioonline.com.br','radardatransparencia.atricon.org.br']);
function safeUrl(raw){const u=new URL(raw,BASE);if(u.protocol!=='https:'||u.username||u.password||u.port||!HOSTS.has(u.hostname))throw Error('Destino fora das fontes autorizadas');return u;}
async function checkLink(raw,fetcher=fetch){
 try{
  let u=safeUrl(raw);const original=u;
  for(let hops=0;hops<6;hops++){
   const resp=await fetcher(u.href,{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'Manari-PNTP-Audit/1.0','Accept':'text/html,application/json;q=0.9,*/*;q=0.1'}});
   if([301,302,303,307,308].includes(resp.status)){const next=resp.headers.get('location');if(!next)return {status:'uncertain',detail:'Redirecionamento sem destino'};u=safeUrl(new URL(next,u).href);continue;}
   if([404,410].includes(resp.status))return {status:'broken',detail:'HTTP '+resp.status};
   if(!resp.ok)return {status:'uncertain',detail:'HTTP '+resp.status+' — requer conferência'};
   if(original.pathname!=='/'&&u.pathname==='/'&&u.hostname===original.hostname)return {status:'uncertain',detail:'Redirecionado à página inicial'};
   // A resposta HTTP não prova que uma tabela dinâmica possua registros.
   return {status:'ok',detail:'HTTP '+resp.status};
  }
  return {status:'uncertain',detail:'Excesso de redirecionamentos'};
 }catch(e){return {status:'uncertain',detail:'Falha de acesso ou tempo limite'};}
}
async function checkCriterion(r,{cfg,fetcher=fetch,linkCache=new Map(),recordCache=new Map(),meta}){
 const cachedLink=url=>{if(!linkCache.has(url))linkCache.set(url,checkLink(url,fetcher));return linkCache.get(url);};
 // A página local de referências não substitui o teste dos seus destinos complementares.
 const links=await Promise.all([r.url,...(r.secondary||[]).map(s=>s.url)].map(cachedLink));
 let link_status=links.some(x=>x.status==='broken')?'broken':links.some(x=>x.status==='uncertain')?'uncertain':'ok';
 let content_status='unknown',record_count=null,detail=links.map(x=>x.detail).join('; ');
 if(r.source==='central'){
  try{
   if(!recordCache.has(r.module))recordCache.set(r.module,D.published(cfg,r.module,fetcher));
   const summary=await recordCache.get(r.module);record_count=summary.count;
   content_status=summary.count?'available':'empty';
   if(summary.count===0){
    // Legacy records are preserved by consulta.js; never claim an empty page if this source fails.
    try{
     const legacy=await fetcher(new URL('dados.json',safeUrl(r.url)).href,{signal:AbortSignal.timeout(12000),redirect:'error'});
     if(!legacy.ok)throw Error();
     const j=await legacy.json();if(!Array.isArray(j.registros))throw Error();
     if(j.registros.length){content_status='available';detail+='; há registros no acervo local';}
     else detail+='; nenhum registro publicado na Central ou no acervo local';
    }catch{content_status='unknown';detail+='; Central sem registros, acervo local não confirmado';}
   }
  }catch{detail+='; consulta dos registros falhou';}
 }else{
  // For external dynamic grids, no generic HTML test can reliably establish record counts.
  // An explicit statement verified by the sector remains a separate, attributed signal.
  if(meta?.content_status==='empty'){content_status='empty';detail+='; setor declarou consulta sem registros em '+meta.verified_on;}
  else if(meta?.content_status==='available'){content_status='available';detail+='; informação localizada pelo setor em '+meta.verified_on;}
  else detail+='; conteúdo externo requer conferência (HTTP não confirma registros)';
 }
 return {criterion_id:r.id,checked_at:new Date().toISOString(),link_status,content_status,record_count,detail:detail.slice(0,1000)};
}
async function run(){
 const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../www/portal-runtime.js'),'utf8'),ctx);
 const cfg=ctx.window.MANARI_PUBLIC_CONFIG;if(!cfg?.supabaseUrl||!cfg?.supabaseAnonKey)throw Error('Configuração pública ausente');
 let meta=[];try{meta=await D.getRows(cfg,'portal_pntp_source_metadata',{select:'criterion_id,content_status,verified_on'});}catch{}
 const byId=new Map(meta.map(m=>[m.criterion_id,m])),linkCache=new Map(),recordCache=new Map(),results=[];
 for(let i=0;i<R.length;i+=4)results.push(...await Promise.all(R.slice(i,i+4).map(r=>checkCriterion(r,{cfg,linkCache,recordCache,meta:byId.get(r.id)}))));
 if(results.length!==96||new Set(results.map(r=>r.criterion_id)).size!==96)throw Error('Cobertura incompleta');
 console.log(JSON.stringify({checked:results.length,broken:results.filter(r=>r.link_status==='broken').length,uncertain:results.filter(r=>r.link_status==='uncertain').length,empty:results.filter(r=>r.content_status==='empty').length,unknown:results.filter(r=>r.content_status==='unknown').length}));
 if(process.env.PNTP_WRITE_RESULTS!=='true')return results;
 const key=process.env.PNTP_MONITOR_SERVICE_KEY;if(!key)throw Error('Chave do monitor não configurada');
 // This secret is available only in the scheduled server-side job; never sent to external sources.
 const response=await fetch(cfg.supabaseUrl+'/rest/v1/portal_pntp_link_checks?on_conflict=criterion_id',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(results),redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error('Não foi possível persistir resultados: HTTP '+response.status);
 console.log('Resultados gravados no painel.');
 return results;
}
module.exports={safeUrl,checkLink,checkCriterion,run};
if(require.main===module)run().catch(e=>{console.error(e.message);process.exitCode=1;});
