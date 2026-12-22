const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../www/portal-service-directory.js');
test('serviços usam o sistema próprio; só consultas do Município Online saem do portal',()=>{for(const base of ['https://portal.example/index.html','https://portal.example/prefeitura/www/index.html#home']){for(const label of ['e-SIC','e-SIC · Manari','LAI / e-SIC'])assert.equal(D.resolve(label,base).url,new URL('./esic/',base).href);assert.equal(D.resolve('Ouvidoria Municipal',base).url,new URL('./ouvidoria/',base).href);for(const s of D.services){const d=D.resolve(s.title,base);assert.notEqual(new URL(d.url).hostname,'w3d.app.br',s.title);assert.equal(d.internal,new URL(d.url).hostname==='portal.example',s.title)}}});
test('receitas, contracheque e folha possuem destinos distintos e específicos',()=>{const base='https://portal.example/';assert.match(D.resolve('Receitas',base).url,/municipioonline.*\/receita$/);assert.equal(D.resolve('Contracheque Online',base).url,'https://portal.example/transparencia/contracheque/');assert.match(D.resolve('Folha de Pagamento',base).url,/modulo=servidores_remuneracoes$/)});
test('nenhuma página liga à plataforma antiga fora do acervo e da chave do e-SIC',()=>{const allowed=new Set(['www/transparencia/acervo/index.html','www/portal-service-directory.js','www/esic/index.html']);for(const f of fs.readdirSync('www',{recursive:true})){const p='www/'+f;if(!/\.(html|m?js)$/.test(p)||allowed.has(p))continue;assert.doesNotMatch(fs.readFileSync(p,'utf8'),/w3d\.app\.br/,p)}const a=fs.readFileSync('www/transparencia/acervo/index.html','utf8');for(const s of D.services)if(s.url.includes('w3d.app.br'))assert(a.includes('href="'+s.url+'"'),s.id)});
test('destinos próprios existem no portal',()=>{for(const u of Object.values(D.destinations)){if(u.startsWith('https:'))continue;const f='www'+u.split(/[?#]/)[0]+'index.html';assert(fs.existsSync(f),u)}});
test('catálogo preserva origem, documentos e histórico e não publica raiz genérica nem localhost',()=>{assert(D.services.length>50);const urls=new Set;for(const s of D.services){const u=new URL(s.url);assert.equal(u.protocol,'https:');assert(['w3d.app.br','www.municipioonline.com.br'].includes(u.hostname));assert.notEqual(u.pathname,'/manari/');assert.equal(s.status,200);assert.match(s.origin,/W3D|Município Online/);assert(!urls.has(s.url));urls.add(s.url)}for(const id of Object.values(D.modules))assert(D.services.some(s=>s.id===id),id)});
test('serviço sem configuração fica sem destino, sem busca ou redirecionamento para a Transparência',()=>{for(const label of ['frota','CRAS','CREAS','Atendimento à Família','Benefícios e Programas','CadÚnico','Atendimento Transportes','Serviço futuro']){const d=D.resolve(label,'https://portal.example/www/index.html');assert.equal(d.unmapped,true,label);assert.equal(d.url,null,label)}});
test('roteamento público tem prioridade sobre os manipuladores antigos',()=>{let handler;const urls=[];const window={document:{},location:{href:'https://portal.example/www/index.html',assign:u=>urls.push(u)},addEventListener:(event,fn,capture)=>{assert.equal(event,'click');assert.equal(capture,true);handler=fn}};vm.runInNewContext(fs.readFileSync('www/portal-service-directory.js','utf8'),{window,URL});for(const label of ['Contracheque Online','Ouvidoria','e-SIC','Receitas']){let stopped=false;const target={getAttribute:k=>k==='data-service'?label:null,querySelector:()=>null,textContent:label};handler({target:{closest:()=>target},preventDefault(){},stopImmediatePropagation(){stopped=true}});assert(stopped)}assert.equal(urls[0],'https://portal.example/www/transparencia/contracheque/');assert.equal(urls[1],'https://portal.example/www/ouvidoria/');assert.equal(urls[2],'https://portal.example/www/esic/');assert.match(urls[3],/municipioonline.*receita$/)});
test('central mantém os serviços municipais e abre consultas específicas do Município Online',()=>{
  const s=fs.readFileSync('www/transparencia/index.html','utf8');
  assert(!s.includes('src="./app.js'));
  assert(s.includes('directory.js'));
  assert(s.includes('data-municipio='));
  const base='https://municipioonline.com.br/pe/prefeitura/manari/cidadao/';
  const consultas={
    receita: 'receita?tiporeceita=arrecadada',
    orc_receita: 'receita?tiporeceita=Receitas',
    receitas_extra_orcamentarias: 'receita?operacao=ReceitasExtras',
    transferencia_s_financeiras_transferencias_financeiras_recebidas: 'receita?operacao=repassesrecebidos',
    orc_despesa: 'despesa?operacao=DespesaOrcamentaria',
    despesas_despesas_gerais: 'despesa?operacao=ResumoOrc',
    despesas_despesas_detalhadas: 'despesa?operacao=Empenhos',
    despesas_despesas_liquidadas: 'despesa?operacao=Liquidacoes',
    despesas_pagamentos: 'despesa?operacao=Pagamentos',
    despesas_despesas_extra_orcamentarias: 'despesa?operacao=ExtraOrcamentario',
    recursos_humanos_diarias: 'diarias',
    folha_publica: 'servidor',
  };
  for(const [id,path] of Object.entries(consultas)) {
    const optOut=id==='folha_publica'?' data-sector-request="folha-publica"':'';
    assert(s.includes('id="'+id+'"'+optOut+' href="'+base+path+'" data-municipio='),id);
  }
  assert.equal(new Set([...s.matchAll(/href="([^"]+)" data-municipio=/g)].map(m=>m[1])).size,12);
  for(const service of D.services) {
    const url=consultas[service.id]?base+consultas[service.id]:D.destinations[service.id]||service.url;
    assert(s.includes('href="'+url+'"'),service.id);
  }
  assert(s.includes('href="/esic/"'));
  assert(s.includes('href="../ouvidoria/"'));
  assert(!s.includes('href="../servidor/"'));
});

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

test('contracheque abre na mesma aba do portal, sem coletar credenciais',()=>{
  const home=fs.readFileSync('www/transparencia/index.html','utf8'),page=fs.readFileSync('www/transparencia/contracheque/index.html','utf8'),headers=fs.readFileSync('www/_headers','utf8');
  assert.equal([...home.matchAll(/href="\/transparencia\/contracheque\/"/g)].length,3);
  assert.doesNotMatch(home,/\/servidor\/login/);
  assert.doesNotMatch(home,/href="\/transparencia\/contracheque\/"[^>]*target=/);
  const source=D.services.find(s=>s.id==='recursos_humanos_emissao_de_contracheque');
  assert.equal(source.url,'https://www.municipioonline.com.br/pe/prefeitura/manari/servidor/login');
  assert.equal(D.resolve('Meu contracheque','https://portal.example/').internal,true);
  assert.match(page,/<iframe src="https:\/\/www\.municipioonline\.com\.br\/pe\/prefeitura\/manari\/servidor\/login"/);
  assert.doesNotMatch(page,/<(?:form|input|script)\b/i);
  assert.match(page,/sandbox="allow-forms allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox"/);
  assert.match(page,/Ajuda e acesso alternativo/);
  assert.match(page,/não recebe nem armazena seu CPF, senha ou demonstrativo/);
  assert.match(headers,/\/transparencia\/contracheque\/\n\s+X-Robots-Tag: noindex, nofollow\n\s+Cache-Control: no-store/);
  assert.match(headers,/form-action 'none'; frame-ancestors 'none'/);
});
