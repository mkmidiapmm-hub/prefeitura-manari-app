const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('www/portal-cms.js','utf8');
const context={window:{MANARI_CONFIG:{}}};vm.createContext(context);vm.runInContext(source,context);
const {sectorGroups}=context.window.ManariSectorCMS;
const departments=[{code:'financas',name:'Finanças'},{code:'obras',name:'Infraestrutura e Obras'},{code:'saude',name:'Saúde'}];
const modules=[{module:'receitas',department_code:'financas',active:true},{module:'obras_publicas',department_code:'obras',active:true},{module:'saude_servicos',department_code:'saude',active:true},{module:'inativo',department_code:'financas',active:false}];
const snapshot=groups=>JSON.parse(JSON.stringify(groups.map(g=>({id:g.id,modules:g.modules.map(m=>m.module)}))));
test('administrador enxerga todas as abas ativas; módulos inativos ficam ocultos',()=>{
 assert.deepEqual(snapshot(sectorGroups({active:true,role:'admin'},modules,departments)),[{id:'financas',modules:['receitas']},{id:'obras',modules:['obras_publicas']},{id:'saude',modules:['saude_servicos']}]);
});
test('servidores veem apenas o setor e os módulos expressamente autorizados',()=>{
 assert.deepEqual(snapshot(sectorGroups({active:true,role:'manager',department:'Saúde',can_manage_documents:true,modules:['saude_servicos','inativo']},modules,departments)),[{id:'saude',modules:['saude_servicos']}]);
 assert.deepEqual(snapshot(sectorGroups({active:true,role:'staff',department:'Finanças',can_manage_documents:true,modules:['receitas']},modules,departments)),[{id:'financas',modules:['receitas']}]);
 assert.deepEqual(snapshot(sectorGroups({active:true,role:'staff',department:'Finanças',can_manage_documents:false,modules:['receitas']},modules,departments)),[]);
 assert.deepEqual(snapshot(sectorGroups({active:false,role:'admin'},modules,departments)),[]);
 assert.deepEqual(snapshot(sectorGroups(null,modules,departments)),[]);
});
test('cadastros e leitura administrativa permanecem protegidos por permissões; troca de abas não exibe respostas antigas',()=>{
 assert.match(source,/if\(!allowed\(module\)\)throw Error/);
 assert.match(source,/query=query\.in\('department'/);
 assert.match(source,/if\(epoch!==requestEpoch\)return/);
 assert.match(source,/if\(id===null&&staff\.role!=='admin'\)return/);
 assert.match(source,/function roleCanPublish\(\)\{return \['admin','manager','rh'\]/);
 assert.match(source,/data-pntp-review/);
 assert.match(source,/data-import/);
 assert.match(source,/data-new/);
 const auth=fs.readFileSync('www/portal-auth.js','utf8');
 assert.match(auth,/await window\.ManariSectorCMS\.open\(\)/);
 assert.match(auth,/function openCentral\(\)/);
 assert.doesNotThrow(()=>new vm.Script(auth));
 assert.doesNotThrow(()=>new vm.Script(fs.readFileSync('www/portal-feed.js','utf8')));
});
