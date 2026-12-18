const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../www/portal-cms.js'),'utf8');
const U=require('../www/transparency-utils.js');
const cat=require('../www/transparency-catalog.js');
const schema=cat.modules.find(x=>x.module==='prestacao_contas');
const helpers=source.slice(source.indexOf('  function hasAccountsAttachments('),source.indexOf('  function renderForm(',source.indexOf('  function hasAccountsAttachments(')));
const saver=source.slice(source.indexOf('  async function saveRecord('),source.indexOf('  function renderPreview('));
const mockFile=(name,size=10)=>({name,size,type:'application/pdf'});
const oldUrl='https://example.com/oficio.pdf',sourceUrl='https://example.com/origem',existing='Documento anterior — https://example.com/anterior.pdf';
function setup(opts={}){
 const calls=[],payloads=[],st={textContent:''},list={value:existing},input={files:opts.files??[mockFile('balanco.pdf'),mockFile('relatorio.pdf')],value:'chosen'},info={textContent:''};
 const form={dataset:{},querySelector:(s)=>s==='.mpcms-form-status'?st:s==='[name="_accounts_attachments"]'?input:s==='[name="documents"]'?list:s==='[data-accounts-files]'?info:null,querySelectorAll:()=>[]};
 const vals={_title:'Prestação de Contas de Governo 2022',_summary:'Migração parcial',exercise:'2022',type:'Prestação de Contas de Governo',submitted_at:'2023-03-31',documents:existing,_source_url:sourceUrl,_accounts_reviewed:opts.confirm===false?null:'on',_file:opts.main??null};
 const ctx={U,trainingProfile:null,scannedAttachments:{get:()=>null},roleCanPublish:()=>opts.canPublish!==false,staff:{role:'admin'},FormData:class{get(k){return vals[k]??null;}},uploadFile:async(f,m)=>{if(!f)return null;calls.push([f.name,m]);if(opts.fail===f.name)throw Error('Falha simulada');return 'https://example.com/'+f.name;},getClient:async()=>({from:()=>({update:(p)=>{payloads.push(p);return {eq:()=>({select:()=>({single:async()=>({error:null})})})}}})}),openModule:()=>{},setTimeout:()=>{}};
 vm.createContext(ctx);vm.runInContext(helpers+saver,ctx);
 return {ctx,st,list,input,info,calls,payloads,run:()=>ctx.saveRecord({currentTarget:form,preventDefault(){}},opts.schema??schema,{id:'1',department:'controle_interno',file_url:oldUrl},opts.status??'published')};
}
test('campo opcional correto, apenas Prestação de Contas habilita múltiplos arquivos',()=>{const {ctx}=setup();assert.equal(schema.fields.find(f=>f.key==='documents').required,false);assert.equal(ctx.hasAccountsAttachments(schema),true);assert.equal(ctx.hasAccountsAttachments({module:'licitacoes',fields:[{key:'documents'}]}),false);assert.equal(ctx.hasAccountsAttachments({module:'prestacao_contas',fields:[]}),false)});
test('enviar dois arquivos mantém ofício, fonte, resumo e anexo anterior',async()=>{let a=setup();await a.run();assert.equal(a.calls.length,2);assert.equal(a.payloads.length,1);const p=a.payloads[0];assert.equal(p.file_url,oldUrl);assert.equal(p.source_url,sourceUrl);assert.equal(p.title,'Prestação de Contas de Governo 2022');assert.equal(p.data.exercise,2022);assert.equal(p.data.submitted_at,'2023-03-31');assert.equal(p.data.documents,existing+'\nbalanco — https://example.com/balanco.pdf\nrelatorio — https://example.com/relatorio.pdf');assert.equal(a.input.value,'')});
for(const [name,opts] of Object.entries({'rascunho':{status:'draft'},'sem autorização':{canPublish:false},'sem revisão':{confirm:false},'extensão não suportada':{files:[mockFile('arquivo.exe')]},'limite de tamanho':{files:[mockFile('arquivo.pdf',21*1024*1024)]},'limite de quantidade':{files:Array.from({length:21},(_,i)=>mockFile(i+'.pdf'))},'nomes duplicados':{files:[mockFile('x.pdf'),mockFile('X.pdf')]},'arquivo vazio':{files:[mockFile('x.pdf',0)]},'mantém ofício principal':{main:mockFile('substituir.pdf')}})){
 test('bloqueia '+name+' antes de enviar qualquer arquivo',async()=>{let a=setup(opts);await a.run();assert.equal(a.calls.length,0);assert.equal(a.payloads.length,0);assert.match(a.st.textContent,/Não foi possível salvar/)});
}
test('falha parcial conserva os links enviados na tela e não muda registro publicado',async()=>{let a=setup({fail:'relatorio.pdf'});await a.run();assert.equal(a.payloads.length,0);assert.match(a.list.value,/balanco\.pdf/);assert.equal(a.input.value,'');assert.match(a.info.textContent,/1 anexos enviados/)});
test('URL inválida não é incorporada',()=>{let {ctx}=setup();assert.throws(()=>ctx.appendAccountsAttachment('','x.pdf','javascript:alert(1)'))});
test('ausência de anexos complementares não altera fluxo existente',async()=>{let a=setup({files:[]});await a.run();assert.equal(a.calls.length,0);assert.equal(a.payloads.length,1);assert.equal(a.payloads[0].file_url,oldUrl);assert.equal(a.payloads[0].data.documents,existing)});
