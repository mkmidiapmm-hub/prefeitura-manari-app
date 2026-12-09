const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=require('../www/portal-auditor-registry.js'),D=require('../www/portal-auditor-data.js'),M=require('../scripts/check-pntp-links.cjs'),C=require('../www/transparency-catalog.js'),config=require('../scripts/gestao-modulos-proprios.json');
const html=fs.readFileSync('www/transparencia/mapa/index.html','utf8');
test('96 critérios com classificação original, um destino, metadados e nomes dos setores',()=>{
 assert.equal(R.length,96);assert.equal(new Set(R.map(r=>r.id)).size,96);
 assert.deepEqual(R.map(r=>r.id).sort(),C.criteria.map(r=>r.id).sort());
 for(const r of R){const c=C.criteria.find(x=>x.id===r.id);assert.equal(r.classification,c.classification);assert.notEqual(r.department,r.departmentCode);const section=[...html.matchAll(/<article id="criterio-([^"]+)"[\s\S]*?<\/article>/g)].find(x=>x[1]===r.id)?.[0];assert.ok(section,r.id);assert.equal((section.match(/<a href=|<a class="auditor-open" href=/g)||[]).length,1,r.id);assert.ok(section.includes('href="'+r.url+'"'),r.id);for(const a of ['last','years','how'])assert.ok(section.includes('data-'+a),r.id);assert.doesNotThrow(()=>M.safeUrl(r.url));if(r.url.startsWith('/'))assert.ok(fs.existsSync(path.join('www',r.url.split('#')[0],'index.html')),r.url);}
});
test('13 critérios pendentes cobertos por seis módulos reais habilitados',()=>{
 const ids=['2.1','2.2','2.3','2.4','2.5','2.8','12.1','12.2','12.6','14.1','16.4','18.6','19.4'];
 const rows=R.filter(r=>ids.includes(r.id));assert.equal(rows.length,13);assert.equal(new Set(rows.map(r=>r.module)).size,6);assert.ok(rows.every(r=>r.source==='central'&&Object.values(config).flat().includes(r.module)));
});
test('datas e anos reais: não inferir exercício do upload, deduplicar, manter ausência',()=>{
 const summary=D.summarize([{data:{exercise:2023},published_at:'2026-11-01T00:00:00Z',updated_at:'2026-11-02T00:00:00Z'},{data:{reference_date:'2024-05-01'},published_at:'2026-12-01T00:00:00Z'},{data:{},published_at:'2026-12-02T00:00:00Z'}]);
 assert.deepEqual(summary,{count:3,last:'2026-12-02',years:['2023','2024']});
 assert.deepEqual(D.summarize([]),{count:0,last:null,years:[]});
});
test('consulta de registros exclusivamente publicados, falha nunca vira zero',async()=>{
 const cfg={supabaseUrl:'https://example.invalid',supabaseAnonKey:'test'};
 const fetcher=async u=>{const x=new URL(u);assert.equal(x.searchParams.get('status'),'eq.published');return {ok:true,json:async()=>[]};};
 assert.equal((await D.published(cfg,'obras_publicas',fetcher)).count,0);
 await assert.rejects(()=>D.published(cfg,'obras_publicas',async()=>({ok:false,status:503})));
});
test('monitor distingue link quebrado, indisponibilidade e registros não confirmados',async()=>{
 const ok=async()=>({status:200,ok:true,headers:new Headers()});
 assert.equal((await M.checkLink('https://w3d.app.br/manari/receita/',ok)).status,'ok');
 assert.equal((await M.checkLink('https://w3d.app.br/manari/receita/',async()=>({status:404,ok:false,headers:new Headers()}))).status,'broken');
 assert.equal((await M.checkLink('https://w3d.app.br/manari/receita/',async()=>({status:503,ok:false,headers:new Headers()}))).status,'uncertain');
 assert.throws(()=>M.safeUrl('http://127.0.0.1/'));assert.throws(()=>M.safeUrl('https://w3d.app.br.evil.test/'));
 const r=R.find(x=>x.source==='w3d');const res=await M.checkCriterion(r,{cfg:{},fetcher:ok});assert.equal(res.link_status,'ok');assert.equal(res.content_status,'unknown');
 const local=R.find(x=>x.source==='central');const cfg={supabaseUrl:'https://example.invalid',supabaseAnonKey:'test'};
 const mock=async u=>{const url=String(u);if(url.includes('/rest/v1/'))return {ok:true,status:200,json:async()=>[]};if(url.endsWith('dados.json'))return {ok:true,status:200,json:async()=>({registros:[]})};return ok();};
 assert.equal((await M.checkCriterion(local,{cfg,fetcher:mock})).content_status,'empty');
 const failed=async u=>String(u).includes('/rest/v1/')?{ok:false,status:500}:ok();
 assert.equal((await M.checkCriterion(local,{cfg,fetcher:failed})).content_status,'unknown');
});
test('campos públicos separados das notas privadas, autorização e monitor desativado por padrão',()=>{
 const sql=fs.readFileSync('database/proposta-guia-auditor.sql','utf8');assert.match(sql,/enable row level security/g);assert.match(sql,/can_review_criterion\(criterion_id,true\)/);assert.match(sql,/grant select on public\.portal_pntp_source_metadata to anon,authenticated/);assert.doesNotMatch(sql,/\b(?:drop table|delete from|truncate)\b/i);
 const wf=fs.readFileSync('.github/workflows/pntp-monitor.yml','utf8');assert.match(wf,/refs\/heads\/main/);assert.match(wf,/PNTP_MONITOR_ENABLED == 'true'/);assert.match(wf,/cron: '0 10 \* \* \*'/);
 for(const file of ['www/index.html','www/transparencia/index.html']){const s=fs.readFileSync(file,'utf8');assert.match(s,/Guia do Auditor PNTP/);assert.match(s,/https:\/\/radardatransparencia\.atricon\.org\.br\//);}
 for(const file of ['www/portal-auditor-data.js','www/portal-auditor-registry.js','www/transparencia/mapa/auditor.js','www/portal-pntp-review.js'])assert.doesNotThrow(()=>new vm.Script(fs.readFileSync(file,'utf8')));
});

test('metadados ausentes não ganham rótulo nem valor fictício',()=>{
 const r=R.find(x=>x.id==='3.1'),local=R.find(x=>x.source==='central');
 assert.deepEqual(D.publicFields(r),{last:null,years:[],how:''});
 assert.deepEqual(D.publicFields(r,{source_updated_on:'2026-11-30',available_years:[2023,2024,2023],filter_help:'Selecione o exercício'}),{last:'2026-11-30',years:['2023','2024'],how:'Filtro: Selecione o exercício'});
 assert.equal(D.publicFields(local,null,{last:null,years:[]}).last,null);
 assert.deepEqual(D.publicFields(local,null,{last:'2026-11-30',years:['2024']}).years,['2024']);
 assert.equal((html.match(/class="auditor-meta" hidden/g)||[]).length,96);
 assert.equal((html.match(/<div hidden><dt>Última atualização<\/dt><dd data-last><\/dd>/g)||[]).length,96);
 assert.equal((html.match(/<div hidden><dt>Anos disponíveis<\/dt><dd data-years><\/dd>/g)||[]).length,96);
 const js=fs.readFileSync('www/transparencia/mapa/auditor.js','utf8');
 assert.match(js,/last\.parentElement\.hidden=!fields\.last/);
 assert.match(js,/years\.parentElement\.hidden=!fields\.years\.length/);
 assert.doesNotMatch(js,/content_status|verified_on|data-records|Não confirmada|Não confirmados/);
});
