const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),cp=require('node:child_process'),os=require('node:os');
const config=require('../scripts/gestao-modulos-proprios.json'),C=require('../www/transparency-catalog.js');
const expected=Object.values(config).flat();
const root=path.resolve(__dirname,'..');
test('a configuração contém exatamente os 28 módulos solicitados, com 81 módulos ativos de referência',()=>{
 assert.equal(expected.length,28);assert.equal(new Set(expected).size,28);assert.equal(Object.keys(config).length,10);
 const schemas=[...C.modules,{module:'transporte_escolar',department_code:'educacao',active:true},{module:'ouvidoria_relatorios',department_code:'ouvidoria',active:true}];
 assert.equal(schemas.length,81);assert.equal(schemas.filter(m=>!expected.includes(m.module)).length,53);
 for(const [dep,modules] of Object.entries(config))for(const module of modules)assert.ok(schemas.some(m=>m.module===module&&m.department_code===dep),module);
 assert.ok(!expected.includes('pagamentos'));assert.ok(expected.includes('ordem_pagamentos'));assert.ok(expected.includes('emendas'));assert.ok(!expected.includes('convenios'));
});
test('build separado restringe navegação por perfil e mantém PNTP e código público originais',()=>{
 // Executa em diretório temporário, evitando conflito com outros testes de build.
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'manari-gestao-'));
 try{
  fs.mkdirSync(path.join(temp,'scripts'));fs.mkdirSync(path.join(temp,'www'));
  for(const file of ['build-gestao.cjs','gestao-modulos-proprios.json'])fs.copyFileSync(path.join(root,'scripts',file),path.join(temp,'scripts',file));
  for(const file of ['portal-runtime.js','transparency-catalog.js','transparency-utils.js','portal-pntp-review.js','portal-auditor-registry.js','portal-auth.js','portal-cms.js','portal-access-requests.js','portal-auth.css','portal-cms.css','portal-feed.css','app-icon-192.png'])fs.copyFileSync(path.join(root,'www',file),path.join(temp,'www',file));
  const original=fs.readFileSync(path.join(temp,'www/portal-cms.js'),'utf8');
  cp.execFileSync(process.execPath,[path.join(temp,'scripts/build-gestao.cjs')],{cwd:temp});
  const src=fs.readFileSync(path.join(temp,'dist-gestao/portal-cms.js'),'utf8');
  const context={window:{}};vm.runInNewContext(src,context);
  const {sectorGroups,centralVisible}=context.window.ManariSectorCMS;
  const modules=[...C.modules,{module:'transporte_escolar',department_code:'educacao',active:true},{module:'ouvidoria_relatorios',department_code:'ouvidoria',active:true}];
  const deps=Object.keys(config).map(code=>({code,name:code}));const normalize=v=>JSON.parse(JSON.stringify(v));
  assert.deepEqual(normalize(sectorGroups({role:'admin',active:true},modules,deps).flatMap(g=>g.modules.map(m=>m.module)).sort()),expected.slice().sort());
  assert.equal(centralVisible('receitas'),false);assert.equal(centralVisible('emendas'),true);assert.equal(centralVisible('nao_existente'),false);
  for(const [department,mods] of Object.entries(config)){
   const profile={role:'manager',active:true,department,can_manage_documents:true,modules:modules.filter(m=>m.department_code===department).map(m=>m.module)};
   assert.deepEqual(normalize(sectorGroups(profile,modules,deps).flatMap(g=>g.modules.map(m=>m.module)).sort()),mods.slice().sort());
  }
  assert.equal(sectorGroups({role:'staff',active:true,department:'financas',can_manage_documents:true,modules:['receitas']},modules,deps).length,0);
  assert.equal(sectorGroups({role:'staff',active:true,department:'financas',can_manage_documents:false,modules:['divida_ativa']},modules,deps).length,0);
  assert.match(src,/reviewSchemas=\(data\|\|\[\]\)\.filter\(s=>allowed\(s\.module\)\)/);
  assert.match(src,/schemas=reviewSchemas\.filter\(s=>centralVisible\(s\.module\)\)/);
  assert.match(src,/schemas:reviewSchemas,host:/);
  assert.match(src,/if\(!centralVisible\(module\)\)throw Error/);
  assert.match(src,/if\(!schema\|\|!group\|\|!allowed\(module\)\)return/);
  assert.equal(fs.readFileSync(path.join(temp,'www/portal-cms.js'),'utf8'),original);
  assert.match(fs.readFileSync(path.join(temp,'dist-gestao/portal-pntp-review.js'),'utf8'),/https:\/\/www\.manari\.pe\.gov\.br\/esic\//);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
