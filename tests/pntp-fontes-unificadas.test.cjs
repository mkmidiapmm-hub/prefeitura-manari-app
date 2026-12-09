const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('www/transparencia/mapa/index.html','utf8'),hub=fs.readFileSync('www/transparencia/mapa/fontes/index.html','utf8');
const rows=[...html.matchAll(/<article id="criterio-([^"]+)"[\s\S]*?<\/article>/g)];
const get=id=>rows.find(m=>m[1]===id)?.[0]||'';
test('96 critérios possuem exatamente um destino e aviso explícito',()=>{
 assert.equal(rows.length,96);assert.equal(new Set(rows.map(x=>x[1])).size,96);
 for(const [row,id] of rows){assert.equal((row.match(/<a href=/g)||[]).length,1,id);assert.match(row,/class="source-note"/,id);}
});
test('13 pendências usam canal vigente sem alegar evidência de publicação',()=>{
 const missing=['2.1','2.2','2.3','2.4','2.5','2.8','12.1','12.2','12.6','14.1','16.4','18.6','19.4'];
 assert.deepEqual(rows.filter(x=>x[0].includes('data-source-status="sem_consulta"')).map(x=>x[1]),missing);
 for(const id of missing){assert.match(get(id),/Consulta específica ainda não vinculada/);assert.match(get(id),/https:\/\/w3d\.app\.br\/ouvidoria\/manari\/menu_lateral\//);}
});
test('11 critérios compostos preservam fontes complementares e o 4.1 tem destino contábil direto',()=>{
 const ids=['2.6','8.4','9.2','13.1','13.3','13.4','15.3','17.3','18.1','18.2','19.3'];
 assert.deepEqual(rows.filter(x=>x[0].includes('data-source-status="fontes_reunidas"')).map(x=>x[1]),ids);
 for(const id of ids){assert.ok(get(id).includes('/transparencia/mapa/fontes/#criterio-'+id));const section=[...hub.matchAll(/<article class="publication" id="criterio-([^"]+)"[\s\S]*?<\/article>/g)].find(x=>x[1]===id);assert.ok(section,id);assert.ok((section[0].match(/<a href=/g)||[]).length>=2,id);}
 assert.match(get('4.1'),/municipioonline\.com\.br\/pe\/prefeitura\/manari\/cidadao\/despesa#resumoOrc/);
});
test('falhas essenciais informadas continuam visíveis e não viram certificação',()=>{
 for(const id of ['3.1','3.2','4.1','4.2','4.3','11.5','11.6'])assert.match(get(id),/série histórica/,id);
 assert.match(get('11.6'),/atualidade e série histórica/);
 for(const id of ['11.8','11.9','11.10'])assert.match(get(id),/não foram localizados/,id);
 assert.match(html,/não certificam atendimento/);
});
test('atalho e-SIC absoluto funciona a partir de endereço independente',()=>{
 const source=fs.readFileSync('www/portal-pntp-review.js','utf8');
 assert.match(source,/href="https:\/\/www\.manari\.pe\.gov\.br\/esic\/"/);
 assert.doesNotMatch(source,/href="esic\/"/);
 assert.equal(new URL('https://www.manari.pe.gov.br/esic/','https://manari-gestao-municipal.pages.dev/').href,'https://www.manari.pe.gov.br/esic/');
 assert.doesNotThrow(()=>new vm.Script(source));
});
