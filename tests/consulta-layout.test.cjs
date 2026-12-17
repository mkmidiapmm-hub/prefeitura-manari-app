const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const catalog=require('../www/transparency-catalog.js');
const {presentationGroups,dateKey,yearKey,recordOrder,duplicateSummary}=require('../www/transparencia/consultas/consulta.js');
const cols=m=>[{key:'title',label:'Título'},{key:'summary',label:'Resumo'},...catalog.modules.find(x=>x.module===m).fields.map(f=>({key:'data:'+f.key,label:f.label,type:f.type})),{key:'file',label:'Documento',link:true},{key:'source',label:'Fonte',link:true}];
test('licitações mantêm número, modalidade, objeto, data, situação e valores na tabela principal',()=>{
 const keys=presentationGroups('licitacoes',cols('licitacoes')).flatMap(g=>g.cols.map(c=>c.key));
 for(const f of ['title','data:process_number','data:modality','data:object','data:opening_date','data:exercise','data:estimated_value','data:homologated_value','data:status_detail'])assert.ok(keys.includes(f),f);
 assert.ok(!keys.includes('summary'));
});
test('contratos mostram os dados essenciais e não inventam situação',()=>{
 const keys=presentationGroups('contratos',cols('contratos')).flatMap(g=>g.cols.map(c=>c.key));
 for(const f of ['data:contract_number','data:supplier','data:object','data:amount','data:start_date','data:end_date'])assert.ok(keys.includes(f),f);
 assert.ok(!keys.includes('data:status_detail'));
});
test('resumo só é ocultado quando é duplicação textual de um campo publicado',()=>{
 const c=cols('licitacoes');
 assert.equal(duplicateSummary({summary:'Objeto: aquisição','data:object':'Objeto: aquisição'},c),true);
 assert.equal(duplicateSummary({summary:'Informação complementar','data:object':'Objeto: aquisição'},c),false);
});
test('filtro usa data da licitação, preservando exercício informado e não data de publicação',()=>{
 const r={data:{exercise:2024,opening_date:'2025-04-13'},published_at:'2026-12-17T00:00:00Z'};
 assert.equal(dateKey(r),'2025-04-13');assert.equal(yearKey(r),'2024');
});
test('ordem numérica dos contratos e licitações mantém os identificadores originais',()=>{
 for(const [module,key] of [['licitacoes','title'],['contratos','data:contract_number']]){
  const rows=[10,2,1].map(n=>({year:'2024',cells:{[key]:n+'/2024'}}));
  assert.deepEqual(rows.sort((a,b)=>recordOrder(module,a,b)).map(r=>r.cells[key]),['1/2024','2/2024','10/2024']);
 }
});
test('todas as consultas usam a mesma versão do layout e CSV continua usando todos os campos',()=>{
 const paths=fs.readdirSync('www/transparencia/consultas',{withFileTypes:true}).filter(f=>f.isDirectory()).map(f=>'www/transparencia/consultas/'+f.name+'/index.html');
 paths.push('www/transparencia/publicacoes/index.html');
 for(const path of paths){const page=fs.readFileSync(path,'utf8');assert.match(page,/consulta\.css\?v=3/);assert.match(page,/consulta\.js\?v=3/);assert.match(page,/consultation-page/);}
 assert.match(fs.readFileSync('www/transparencia/consultas/consulta.js','utf8'),/filtered\.map\(r=>columns\.map\(c=>r\.cells\[c\.key\]\)\)/);
});
