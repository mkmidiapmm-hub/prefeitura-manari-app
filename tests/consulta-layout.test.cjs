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
test('consultas têm layout e scripts versionados e CSV continua usando todos os campos',()=>{
 const paths=fs.readdirSync('www/transparencia/consultas',{withFileTypes:true}).filter(f=>f.isDirectory()).map(f=>'www/transparencia/consultas/'+f.name+'/index.html');
 paths.push('www/transparencia/publicacoes/index.html');
 for(const path of paths){const page=fs.readFileSync(path,'utf8');assert.match(page,/consulta\.css\?v=8/);assert.match(page,path.includes('/publicacoes/')?/consulta\.js\?v=17/:/consulta\.js\?v=14/);assert.match(page,/consultation-page/);}
 assert.match(fs.readFileSync('www/transparencia/consultas/consulta.js','utf8'),/filtered\.map\(r=>columns\.map\(c=>r\.cells\[c\.key\]\)\)/);
});
const {filtersFor,totals}=require('../www/transparencia/consultas/consulta.js');
test('receitas e despesas têm colunas e filtros de classificação próprios',()=>{
 const rec=presentationGroups('receitas',cols('receitas')).flatMap(g=>g.cols.map(c=>c.key));
 for(const f of ['data:category','data:origin','data:species','data:forecast','data:amount','data:exercise'])assert.ok(rec.includes(f),f);
 const desp=presentationGroups('despesas',cols('despesas')).flatMap(g=>g.cols.map(c=>c.key));
 for(const f of ['data:function','data:subfunction','data:stage','data:amount','data:economic_category','data:funding_source','data:unit','data:supplier'])assert.ok(desp.includes(f),f);
 for(const k of ['data:valor_empenhado','data:valor_liquidado','data:valor_pago','data:unidade_gestora','data:historico'])assert.ok(desp.includes(k),k);
 assert.deepEqual(filtersFor('receitas').slice(0,3).map(f=>f[0]),['data:category','data:origin','data:species']);
 for(const k of ['data:stage','data:function','data:subfunction','data:economic_category','data:funding_source','data:supplier','data:unit'])assert.ok(filtersFor('despesas').some(f=>f[0]===k),k);
 assert.equal(new Set(filtersFor('despesas').map(f=>f[0])).size,filtersFor('despesas').length);
 assert.deepEqual(filtersFor('licitacoes').map(f=>f[0]),['data:status_detail','data:modality','data:contractor','data:supplier','data:type','data:unit']);
});
test('totais somam só registros comparáveis e não misturam exercícios',()=>{
 const r=(year,ref,f,a)=>({year,cells:{'data:reference_date':ref,'data:forecast':f,'data:amount':a}});
 assert.deepEqual(totals('receitas',[r('2026','2026-10-31',100,80.5),r('2026','2026-10-31',50,19.5)]),{items:[['Previsão atualizada',150],['Arrecadado',100]],percent:66.7});
 assert.match(totals('receitas',[r('2025','2025-12-31',1,1),r('2026','2026-10-31',1,1)]).note,/ano/);
 assert.match(totals('receitas',[r('2026','2026-08-31',1,1),r('2026','2026-10-31',1,1)]).note,/mês/);
 const d=(stage,amount)=>({year:'2026',cells:{'data:stage':stage,'data:amount':amount}});
 assert.deepEqual(totals('despesas',[d('Empenhada',10),d('Liquidada',7),d('Paga',5),d('Paga',1.25)]).items,[['Empenhada',10],['Liquidada',7],['Paga',6.25]]);
 const e=(emp,liq,pag)=>({year:'2026',cells:{'data:stage':'Paga','data:amount':emp,'data:valor_empenhado':emp,'data:valor_liquidado':liq,'data:valor_pago':pag}});
 assert.deepEqual(totals('despesas',[e(40000,30000,30000),e(100.5,100.5,50)]).items,[['Empenhado',40100.5],['Liquidado',30100.5],['Pago',30050]]);
 assert.equal(totals('licitacoes',[d('Paga',1)]),null);
 assert.equal(totals('receitas',[]),null);
});
const {showValue}=require('../www/transparencia/consultas/consulta.js');
const rreo=require('../database/imports/2026-12-18-siconfi-rreo/despesas-por-funcao-2023-2026.json');
const asRow=r=>({year:yearKey({data:r}),date:dateKey({data:r}),cells:Object.fromEntries(Object.entries(r).map(([k,v])=>['data:'+k,v??'']))});
test('despesas por função usam exercício e data de referência do demonstrativo, não a publicação',()=>{
 const r={data:{exercicio:2025,data_referencia:'2025-12-31'},published_at:'2026-12-18T00:00:00Z'};
 assert.equal(yearKey(r),'2025');assert.equal(dateKey(r),'2025-12-31');
 const keys=presentationGroups('despesas_por_funcao',cols('despesas_por_funcao')).flatMap(g=>g.cols.map(c=>c.key));
 for(const f of ['data:funcao','data:subfuncao','data:exercicio','data:bimestre','data:esfera','data:dotacao_atualizada','data:valor_empenhado','data:valor_liquidado','data:valor_pago'])assert.ok(keys.includes(f),f);
 for(const k of ['data:bimestre','data:esfera','data:nivel_agregacao','data:funcao','data:subfuncao'])assert.ok(filtersFor('despesas_por_funcao').some(f=>f[0]===k),k);
 assert.equal(showValue('data:nivel_agregacao','subfuncao'),'Subfunção');assert.equal(showValue('data:funcao','Saúde'),'Saúde');
});
test('totais de despesas por função não somam níveis diferentes nem linhas de total',()=>{
 const rows=rreo.filter(r=>r.exercicio===2026).map(asRow);
 const exceto=rows.filter(r=>r.cells['data:esfera']==='Exceto intraorçamentárias');
 const t=totals('despesas_por_funcao',exceto);
 assert.equal(t.basis,'soma das funções');
 assert.deepEqual(t.items,[['Dotação atualizada',138668300],['Empenhado',131316105.43],['Liquidado',114978864.09]]);
 const ambas=totals('despesas_por_funcao',rows);
 assert.deepEqual(ambas.items.map(i=>i[1]),[145728300,138147896.54,120322817.62]);
 const saude=exceto.filter(r=>r.cells['data:funcao']==='Saúde');
 assert.equal(totals('despesas_por_funcao',saude).items[1][1],33967518.49);
 const subs=exceto.filter(r=>r.cells['data:nivel_agregacao']==='subfuncao');
 assert.equal(totals('despesas_por_funcao',subs).basis,'soma das subfunções');
 assert.equal(totals('despesas_por_funcao',subs).items[1][1],131316105.43);
 assert.match(totals('despesas_por_funcao',exceto.filter(r=>r.cells['data:nivel_agregacao']==='total')).note,/total/);
 assert.match(totals('despesas_por_funcao',rreo.map(asRow)).note,/ano/);
 assert.ok(!totals('despesas_por_funcao',exceto).items.some(i=>i[0]==='Pago'));
});
test('ordem segue o demonstrativo dentro de cada exercício e esfera',()=>{
 const rows=rreo.filter(r=>r.exercicio>=2025).map(asRow).sort(()=>0.5-Math.random()).sort((a,b)=>recordOrder('despesas_por_funcao',a,b));
 assert.equal(rows[0].cells['data:linha_total'],'DESPESAS (EXCETO INTRA-ORÇAMENTÁRIAS) (I)');assert.equal(rows[0].year,'2026');
 assert.equal(rows[1].cells['data:funcao'],'Legislativa');
});
test('consultas grandes mostram 100 linhas por vez e montam detalhes só ao abrir',()=>{
 const js=fs.readFileSync('www/transparencia/consultas/consulta.js','utf8');
 assert.match(js,/const PAGE=100/);
 assert.match(js,/fillDetail\(cell,r\)/);
 assert.match(js,/id='consult-more'/);
 assert.match(js,/Prefer='count=exact'/);
 assert.match(fs.readFileSync('www/transparencia/consultas/consulta.css','utf8'),/\.consult-more\)/);
});
test('despesas carregam um exercício por vez',()=>{
 const js=fs.readFileSync('www/transparencia/consultas/consulta.js','utf8');
 assert.match(js,/const byYear=\['despesas','ordem_pagamentos'\]/);
 assert.match(js,/'data->>exercise':'eq\.'\+year/);
 assert.match(js,/searchParams\.set\('ano'/);
});
test('links do guia podem abrir a consulta já filtrada',()=>{
 const js=fs.readFileSync('www/transparencia/consultas/consulta.js','utf8');
 assert.match(js,/'filtro_'\+x\.key\.replace/);
 const mapa=fs.readFileSync('www/transparencia/mapa/index.html','utf8');
 assert.match(mapa,/modulo=despesas&amp;filtro_elemento_despesa=Di%C3%A1rias%20-%20Civil/);
 assert.match(mapa,/modulo=despesas">Empenhos com credor/);
});
test('receitas por natureza somam só as categorias econômicas',()=>{
 const r=(nivel,b,f,o)=>({year:'2025',cells:{'data:nivel':nivel,'data:receita_bruta':b,'data:deducao_fundeb':f,'data:outras_deducoes':o,'data:receita_liquida':b-f-o}});
 const t=totals('receitas_natureza',[r('Categoria econômica',100,10,0),r('Categoria econômica',5,0,0),r('Origem',100,10,0),r('Desdobramento',3,0,0)]);
 assert.deepEqual(t.items,[['Receita bruta',105],['Deduções para o Fundeb',10],['Outras deduções',0],['Receita líquida',95]]);
 assert.match(fs.readFileSync('www/transparencia/mapa/index.html','utf8'),/modulo=receitas_natureza/);
});
test('balanço anual tem consulta própria e está no guia (11.1)',()=>{
 const js=fs.readFileSync('www/transparencia/consultas/consulta.js','utf8');
 assert.match(js,/balanco_anual:\[\['Conta'/);
 assert.match(fs.readFileSync('www/transparencia/mapa/index.html','utf8'),/modulo=balanco_anual/);
});
