const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../www/transparency-catalog.js');
test('mapa público inclui todos os 96 critérios, sem duplicações e com destinos internos existentes',()=>{
 const html=fs.readFileSync('www/transparencia/mapa/index.html','utf8');
 const ids=[...html.matchAll(/id="criterio-([\d.]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,96);assert.equal(new Set(ids).size,96);
 assert.deepEqual(ids.slice().sort(),C.criteria.map(c=>c.id).sort());
 for(const m of html.matchAll(/href="(\/[^"#]*)"/g)){
  const url=m[1],file=path.join('www',url.endsWith('/')?url+'index.html':url);
  assert.ok(fs.existsSync(file),url+' sem arquivo');
 }
 assert.doesNotMatch(html,/Pendência de conferência|Não confirmada|Não confirmados/);
 assert.match(fs.readFileSync('www/transparencia/index.html','utf8'),/href="\.\/mapa\//);
 assert.match(fs.readFileSync('www/sitemap.xml','utf8'),/transparencia\/mapa\//);
});
