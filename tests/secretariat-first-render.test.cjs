const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync('www/app.js','utf8');
const read=p=>fs.readFileSync(p,'utf8');
const ids=['agricultura','tributos','saude','esportes','assistencia','administracao','infraestrutura','financas','educacao','mulher'];
const departments=[...ids,'comunicacao','rh'].map(id=>({id,name:id,icon:'assets/embedded/old-'+id+'.png'}));
const extraChips=['transportes','controle','cras','creas','ouvidoria','planejamento','juridico'].map(id=>({id,name:id,icon:'assets/embedded/old-'+id+'.png'}));
function template(){
 const part=app.slice(app.indexOf('  const officialSecretariatLogos='),app.indexOf('  function values('));
 return vm.runInNewContext(part+';({strip,secretariatHeroLogo})',{departments,extraChips});
}
test('a faixa nasce com a estrutura definitiva e as dez marcas oficiais, sem nenhum src antigo desses setores',()=>{
 const {strip}=template(),html=strip('educacao');
 assert.match(html,/^<nav id="manariSecretariasRail"/);
 assert.match(html,/class="msr-frame" id="secretarias"/);
 assert.equal((html.match(/class="msr-scroll"/g)||[]).length,2);
 for(const id of ids){
  assert.ok(html.includes('data-dept="'+id+'"><span class="msr-logo msr-logo-full" aria-hidden="true"><img src="assets/secretarias/'+id+'.png"'));
  assert.ok(!html.includes('old-'+id+'.png'));
  assert.ok(fs.existsSync('www/assets/secretarias/'+id+'.png'),'arquivo ausente: '+id);
 }
 assert.match(html,/secretaria-chip active" data-dept="educacao"/);
 assert.doesNotMatch(html,/data-dept="(?:cras|creas)"|secretaria-strip-wrap/);
 assert.match(strip('cras'),/secretaria-chip active" data-dept="assistencia"/);
 assert.match(strip('creas'),/secretaria-chip active" data-dept="assistencia"/);
 assert.match(html,/msr-logo msr-logo-contrast" aria-hidden="true"><img src="assets\/embedded\/old-comunicacao.png"/);
});
test('as marcas do cabeçalho também nascem corretas e áreas sem marca nova são preservadas',()=>{
 const {secretariatHeroLogo}=template();
 for(const d of departments){
  const html=secretariatHeroLogo(d);
  if(ids.includes(d.id)){
   assert.match(html,/class="official-secretariat-logo"/);
   assert.ok(html.includes('assets/secretarias/'+d.id+'.png'));
   assert.ok(!html.includes(d.icon));
  }else assert.ok(html.includes(d.icon));
 }
});
test('montagem síncrona e cache atualizado, sem script de troca tardia',()=>{
 assert.match(app,/main\.innerHTML = [^\n]+;\s*mountSecretariatRail\(\);/);
 assert.match(app,/rail\.addEventListener\('click'/);
 assert.match(app,/strip\?\.scrollBy/);
 const html=read('www/index.html');
 assert.match(html,/app\.js\?v=6\.82/);
 assert.doesNotMatch(html,/<script[^>]+secretariat-logos\.js/);
 assert.equal(read('www/secretariat-logos.js').replace(/^\/\/.*$/gm,'').trim(),'');
 assert.match(read('www/service-worker.js'),/manari-v7-24-logos-secretarias/);
});
