const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {routes,isPix,csvCell}=require('../www/transparencia/consultas/consulta.js');
test('as 30 consultas locais têm um módulo de gestão e preservam suas bases históricas',()=>{
 const slugs=fs.readdirSync('www/transparencia/consultas',{withFileTypes:true}).filter(f=>f.isDirectory()).map(f=>f.name).sort();
 assert.equal(Object.keys(routes).length,30);assert.deepEqual(Object.keys(routes).sort(),slugs);
 for(const slug of slugs){assert.ok(fs.existsSync('www/transparencia/consultas/'+slug+'/dados.json'));assert.match(fs.readFileSync('www/transparencia/consultas/'+slug+'/index.html','utf8'),/consulta\.js/);}
 const source=fs.readFileSync('www/transparencia/consultas/consulta.js','utf8');
 assert.match(source,/status:'eq\.published'/);assert.match(source,/module:'eq\.'\+chosen/);
 assert.match(source,/select:'id,title,summary,data,file_url,source_url,published_at,updated_at'/);
 assert.match(source,/Base local histórica/);
});
test('emendas Pix não incluem repasses comuns e o CSV protege contra fórmulas',()=>{
 assert.equal(isPix({data:{transfer_type:'Transferência especial'}}),true);
 assert.equal(isPix({data:{type:'Emenda Pix'}}),true);
 assert.equal(isPix({data:{transfer_type:'Convênio',type:'Individual'}}),false);
 assert.equal(csvCell('=1+1'),'"\'=1+1"');
});
test('entrada da gestão setorial usa cadastro existente e não concede acesso pelo link',()=>{
 const page=fs.readFileSync('www/transparencia/responsaveis/index.html','utf8');
 assert.match(page,/index\.html\?gestao=1/);assert.match(page,/cadastro\.html\?setor=educacao/);
 assert.match(page,/não concede permissões automaticamente/);
 assert.match(fs.readFileSync('www/transparencia/index.html','utf8'),/href="\.\/responsaveis\/"/);
 assert.match(fs.readFileSync('www/sidebar-menu.js','utf8'),/params\.get\('gestao'\)==='1'&&!params\.has\('portal_invite'\)/);
 const cms=fs.readFileSync('www/portal-cms.js','utf8');
 for(const mod of new Set(Object.values(routes)))assert.ok(cms.includes('"'+mod+'"'));
});
