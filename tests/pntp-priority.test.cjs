const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../www/transparency-catalog.js'),U=require('../www/transparency-utils.js');
const window={ManariTransparencyCatalog:C,ManariTransparencyUtils:U};
vm.runInNewContext(fs.readFileSync('www/portal-pntp-review.js','utf8'),{window});
const {selectCriteria,consultation}=window.ManariPntpReview;
test('PNTP prioriza essenciais pendentes e respeita setor e conferência',()=>{
 const reviews=new Map([['3.1',{status:'checked'}],['3.2',{status:'pending'}]]);
 const rows=selectCriteria(C.criteria,reviews,{mode:'essential_pending',department:'financas'});
 assert.equal(rows.length,9);assert.ok(rows.every(c=>c.department==='financas'&&c.classification==='Essencial'&&c.id!=='3.1'));
 assert.equal(selectCriteria(C.criteria,reviews,{mode:'essential'}).length,12);
 assert.equal(selectCriteria(C.criteria,reviews,{mode:'mandatory'}).length,65);
 assert.equal(selectCriteria(C.criteria,reviews,{mode:'recommended'}).length,19);
 assert.equal(selectCriteria(C.criteria,reviews,{q:'relatorio de gestao fiscal',mode:'essential'}).length,1);
 assert.equal(selectCriteria(C.criteria,reviews,{department:'inexistente'}).length,0);
});
test('PNTP distingue site oficial e transparência e aponta consultas financeiras específicas',()=>{
 assert.equal(consultation(C.criteria.find(c=>c.id==='1.1')),'/');
 assert.equal(consultation(C.criteria.find(c=>c.id==='1.2')),'/transparencia/');
 for(const c of C.criteria.filter(c=>c.classification==='Essencial'&&c.department==='financas')){
  if(['3.1','3.2','4.1','4.2','4.3'].includes(c.id))assert.match(consultation(c),/^https:\/\/www\.municipioonline\.com\.br\/pe\/prefeitura\/manari\/cidadao\//);
  else assert.match(consultation(c),/^https:\/\/w3d\.app\.br\/manari\//);
 }
 assert.match(fs.readFileSync('www/portal-pntp-review.js','utf8'),/href="https:\/\/www\.manari\.pe\.gov\.br\/esic\/"/);
});
