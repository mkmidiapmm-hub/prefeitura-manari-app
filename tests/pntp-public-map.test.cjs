const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../www/transparency-catalog.js');
test('mapa público inclui todos os 96 critérios, sem duplicações e com destinos internos existentes',()=>{
 const html=fs.readFileSync('www/transparencia/mapa/index.html','utf8');
 const ids=[...html.matchAll(/id="criterio-([\d.]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,96);assert.equal(new Set(ids).size,96);
 assert.deepEqual(ids.slice().sort(),C.criteria.map(c=>c.id).sort());
 for(const m of html.matchAll(/href="(\/[^"#]*)"/g)){
  const url=m[1].split('?')[0],file=path.join('www',url.endsWith('/')?url+'index.html':url);
  assert.ok(fs.existsSync(file),url+' sem arquivo');
 }
 assert.match(fs.readFileSync('www/transparencia/index.html','utf8'),/href="\.\/mapa\//);
 assert.match(fs.readFileSync('www/sitemap.xml','utf8'),/transparencia\/mapa\//);
});
test('guia do auditor abre primeiro a consulta que tem dados',()=>{
 const html=fs.readFileSync('www/transparencia/mapa/index.html','utf8'),home=fs.readFileSync('www/transparencia/index.html','utf8');
 const links=id=>{const i=html.indexOf('id="criterio-'+id+'"');return [...html.slice(i,html.indexOf('</article>',i)).matchAll(/href="([^"]+)"/g)].map(m=>m[1]);};
 for(const id of ['3.1','3.2','4.1','4.2','4.3','5.1','6.1','6.2','7.1']){
  const external=links(id).filter(u=>u.startsWith('https://municipioonline.com.br/'));
  assert.equal(links(id)[0],external[0],id);
  for(const u of external)assert.ok(home.includes('href="'+u+'"'),id+' '+u);
 }
 for(const id of ['17.1','17.2','17.3'])assert.equal(links(id)[0],'/transparencia/emendas/',id);
 assert.equal(links('14.1')[0],'/ouvidoria/');
 assert.match(links('9.4')[0],/ordem-cronologica-dos-pagamentos$/);
 assert.doesNotMatch(html,/www\.municipioonline/);
});
test('consultas externas avisam que o mês atual pode estar vazio',()=>{
 const aviso='escolha um mês anterior e clique em Pesquisar';
 const html=fs.readFileSync('www/transparencia/mapa/index.html','utf8'),home=fs.readFileSync('www/transparencia/index.html','utf8');
 for(const bloco of html.split('<article ').slice(1))if(bloco.includes('https://municipioonline.com.br/'))assert.ok(bloco.includes(aviso),bloco.slice(0,30));
 assert.ok(home.slice(home.indexOf('id="mo-view"')).includes(aviso));
});
