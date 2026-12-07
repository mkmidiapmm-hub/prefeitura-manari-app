const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../www/portal-service-directory.js');
test('somente e-SIC e Ouvidoria apontam aos módulos próprios, inclusive em subpasta',()=>{for(const base of ['https://portal.example/index.html','https://portal.example/prefeitura/www/index.html#home']){for(const label of ['e-SIC','e-SIC · Manari','e-SIC / Acesso à Informação','LAI / e-SIC','Ouvidoria Municipal']){const d=D.resolve(label,base);assert.equal(d.internal,true);assert.equal(d.url,new URL(label.includes('Ouvidoria')?'./ouvidoria/':'./esic/',base).href)}for(const label of ['Receitas','Despesas','Folha de Pagamento','Contracheque Online','Portal do Servidor','Licitações e Contratos','Prestação de Contas']){const d=D.resolve(label,base);assert.equal(d.internal,false,label);assert(['w3d.app.br','www.municipioonline.com.br'].includes(new URL(d.url).hostname))}}});
test('receitas, contracheque e folha possuem destinos distintos e específicos',()=>{const base='https://portal.example/';assert.equal(D.resolve('Receitas',base).url,'https://w3d.app.br/manari/receita/');assert.equal(D.resolve('Contracheque Online',base).url,'https://www.municipioonline.com.br/pe/prefeitura/manari/servidor/login');assert.match(D.resolve('Folha de Pagamento',base).url,/servidores-e-remuneracoes/);assert(!D.resolve('Receitas',base).url.includes('duodecimo'))});
test('catálogo preserva origem, documentos e histórico e não publica raiz genérica nem localhost',()=>{assert(D.services.length>50);const urls=new Set;for(const s of D.services){const u=new URL(s.url);assert.equal(u.protocol,'https:');assert(['w3d.app.br','www.municipioonline.com.br'].includes(u.hostname));assert.notEqual(u.pathname,'/manari/');assert.equal(s.status,200);assert.match(s.origin,/W3D|Município Online/);assert(!urls.has(s.url));urls.add(s.url)}for(const id of Object.values(D.modules))assert(D.services.some(s=>s.id===id),id)});
test('serviço sem configuração fica sem destino, sem busca ou redirecionamento para a Transparência',()=>{for(const label of ['frota','CRAS','CREAS','Atendimento à Família','Benefícios e Programas','CadÚnico','Atendimento Transportes','Serviço futuro']){const d=D.resolve(label,'https://portal.example/www/index.html');assert.equal(d.unmapped,true,label);assert.equal(d.url,null,label)}});
test('roteamento público tem prioridade sobre os manipuladores antigos',()=>{let handler;const urls=[];const window={document:{},location:{href:'https://portal.example/www/index.html',assign:u=>urls.push(u)},addEventListener:(event,fn,capture)=>{assert.equal(event,'click');assert.equal(capture,true);handler=fn}};vm.runInNewContext(fs.readFileSync('www/portal-service-directory.js','utf8'),{window,URL});for(const label of ['Contracheque Online','Ouvidoria','e-SIC','Receitas']){let stopped=false;const target={getAttribute:k=>k==='data-service'?label:null,querySelector:()=>null,textContent:label};handler({target:{closest:()=>target},preventDefault(){},stopImmediatePropagation(){stopped=true}});assert(stopped)}assert.equal(urls[0],'https://www.municipioonline.com.br/pe/prefeitura/manari/servidor/login');assert.equal(urls[1],'https://portal.example/www/ouvidoria/');assert.equal(urls[2],'https://portal.example/www/esic/');assert.equal(urls[3],'https://w3d.app.br/manari/receita/')});
test('central publica links utilizáveis sem executar consulta local vazia',()=>{const s=fs.readFileSync('www/transparencia/index.html','utf8');assert(!s.includes('src="./app.js'));assert(s.includes('directory.js'));assert(s.includes('Consulta externa'));for(const service of D.services)assert(s.includes('href="'+service.url+'"'));assert(s.includes('href="../esic/"'));assert(s.includes('href="../ouvidoria/"'));assert(!s.includes('href="../servidor/"'))});

test('cliques legados sem serviço são interrompidos antes de qualquer navegação',()=>{
 let handler;const urls=[];const window={document:{},location:{href:'https://portal.example/',assign:u=>urls.push(u)},addEventListener:(_,fn)=>{handler=fn}};
 vm.runInNewContext(fs.readFileSync('www/portal-service-directory.js','utf8'),{window,URL});
 for(const label of ['CRAS','CREAS','CadÚnico','Benefícios e Programas','Atendimento à Família','Apoio ao Produtor','Escolinhas Esportivas']){
  let stopped=false;const target={getAttribute:k=>k==='data-service'?label:null,querySelector:()=>null,textContent:label};
  handler({target:{closest:()=>target},preventDefault(){},stopImmediatePropagation(){stopped=true}});
  assert.equal(stopped,true,label);
 }
 assert.deepEqual(urls,[]);
});

test('Transparência continua disponível pelo seu próprio atalho e serviços fiscais mantêm destino próprio',()=>{
 assert.equal(D.resolve('Portal da Transparência','https://portal.example/www/').url,'https://portal.example/www/transparencia/');
 for(const label of ['IPTU','Nota Fiscal Eletrônica','Certidões','Tributos','Emissão de Guias']){
  const d=D.resolve(label,'https://portal.example/');assert.equal(d.internal,false);assert.equal(new URL(d.url).hostname,'www.municipioonline.com.br');
 }
});
