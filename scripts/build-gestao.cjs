// Build independente da Central de Gestão Municipal. Não altera o diretório www.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),www=path.join(root,'www'),out=path.join(root,'dist-gestao');
const publicBase='https://www.manari.pe.gov.br/';
const ownModules=Object.values(require('./gestao-modulos-proprios.json')).flat();
if(new Set(ownModules).size!==ownModules.length)throw Error('Módulos próprios duplicados');
const files=['portal-runtime.js','transparency-catalog.js','transparency-utils.js','portal-pntp-review.js','portal-auditor-registry.js','portal-auth.js','portal-cms.js','portal-access-requests.js','portal-auth.css','portal-cms.css','portal-feed.css','app-icon-192.png'];
fs.mkdirSync(out,{recursive:true});
for(const file of files)fs.copyFileSync(path.join(www,file),path.join(out,file));
function patch(file,changes){
 const dest=path.join(out,file);let text=fs.readFileSync(dest,'utf8');
 for(const [before,after] of changes){if(text.split(before).length!==2)throw Error('Integração alterada: '+file+' / '+before.slice(0,80));text=text.replace(before,()=>after);}
 new vm.Script(text,{filename:file});fs.writeFileSync(dest,text);
}
// Os módulos continuam utilizando o mesmo Supabase, RLS, armazenamento e cadastros.
// As consultas públicas e a gestão institucional anterior permanecem no portal.
patch('portal-cms.js',[
 ["  const CFG = window.MANARI_CONFIG || {};","  const CFG = window.MANARI_CONFIG || {};\n  const ownModules=new Set("+JSON.stringify(ownModules)+");\n  const centralVisible=module=>ownModules.has(module);\n  let reviewSchemas=[];"],
 ["const permitted=moduleSchemas.filter(m=>m.active!==false&&","const permitted=moduleSchemas.filter(m=>centralVisible(m.module)&&m.active!==false&&"],
 ["    schemas=(data||[]).filter(s=>allowed(s.module));","    reviewSchemas=(data||[]).filter(s=>allowed(s.module));\n    schemas=reviewSchemas.filter(s=>centralVisible(s.module));"],
 ["    if(!allowed(module))throw Error('Módulo não autorizado.');","    if(!allowed(module))throw Error('Módulo não autorizado.');\n    if(!centralVisible(module))throw Error('Módulo oculto nesta Central.');"],
 ["open({client,staff,schemas,host:document.querySelector('.mpcms-view')})","open({client,staff,schemas:reviewSchemas,host:document.querySelector('.mpcms-view')})"],
 ["<strong>Nenhum módulo autorizado.</strong><span>Peça ao administrador para liberar o setor correto para este usuário.</span>","<strong>Nenhum módulo próprio de alimentação disponível neste perfil.</strong><span>As informações mantidas nas plataformas externas não são recadastradas aqui. Consulte as Pendências da Transparência, conforme suas permissões.</span>"],
 ["window.ManariSectorCMS={open,close,sectorGroups};","window.ManariSectorCMS={open,close,sectorGroups,centralVisible};"],
 ["const consultationUrl=module=>Object.hasOwn(consultationSlugs,module)?'transparencia/consultas/'+consultationSlugs[module]+'/':'transparencia/?mod='+encodeURIComponent(module);","const consultationUrl=module=>new URL(Object.hasOwn(consultationSlugs,module)?'transparencia/consultas/'+consultationSlugs[module]+'/':'transparencia/?mod='+encodeURIComponent(module),'"+publicBase+"').href;"],
 ["el.querySelector('.mpcms-close').addEventListener('click',close);","el.querySelector('.mpcms-close').addEventListener('click',()=>{close();window.ManariPortalAuth?.openCentral?.();});"],
 ["if(client)return client;\n    if(!CFG.supabaseUrl","if(window.ManariPortalAuth){client=await window.ManariPortalAuth.getClient();return client;}\n    if(client)return client;\n    if(!CFG.supabaseUrl"]
]);
patch('portal-pntp-review.js',[
 ["const consultation=c=>essentialLinks[c.id]||'/transparencia/mapa/#criterio-'+encodeURIComponent(c.id);","const consultation=c=>new URL(essentialLinks[c.id]||'/transparencia/mapa/#criterio-'+encodeURIComponent(c.id),'"+publicBase+"').href;"]
]);
patch('portal-auth.js',[
 ["<h1>Administração do Portal</h1>","<h1>Gestão Municipal de Manari</h1>"],
 ["async function boot(){bind();if(!await acceptInviteIfPresent())await refreshIdentity()}","async function boot(){bind();if(!await acceptInviteIfPresent())open()}"],
 ["Verifique seu e-mail para confirmar a conta e depois abra novamente este convite.","Confirme seu e-mail pelo link recebido. Depois, volte a este endereço de convite e entre com a senha criada."],
 ["b.querySelector('#mpaInvite').onsubmit=createInvite}","b.querySelector('#mpaInvite').onsubmit=createInvite;const extra=document.createElement('section');extra.className='mpa-card';extra.innerHTML='<h2>Solicitações de acesso</h2><p>Confira os pedidos enviados pelos responsáveis.</p><button class=\"mpa-btn\" data-review-requests>Conferir solicitações</button><div id=\"mfAdminContent\"></div><p><a href=\"https://www.manari.pe.gov.br/index.html?gestao=1\" target=\"_blank\" rel=\"noopener\">Outras ferramentas administrativas do portal</a></p>';b.append(extra);extra.querySelector('[data-review-requests]').onclick=()=>window.ManariAccessRequests?.open();}"]
]);
fs.writeFileSync(path.join(out,'management-config.js'),"window.MANARI_CONFIG={...window.MANARI_PUBLIC_CONFIG,mediaBucket:'manari-media',authRedirectUrl:'https://lokojhow.github.io/prefeitura-manari-app/www/index.html'};\n");
const html='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#0b5c39"><title>Gestão Municipal | Prefeitura de Manari</title><link rel="icon" href="./app-icon-192.png"><link rel="stylesheet" href="./portal-feed.css"><link rel="stylesheet" href="./portal-auth.css"><link rel="stylesheet" href="./portal-cms.css"><link rel="stylesheet" href="./management.css"><script defer src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js"></script><script defer src="./portal-runtime.js"></script><script defer src="./management-config.js"></script><script defer src="./transparency-catalog.js"></script><script defer src="./transparency-utils.js"></script><script defer src="./portal-auditor-registry.js"></script><script defer src="./portal-pntp-review.js"></script><script defer src="./portal-access-requests.js"></script><script defer src="./portal-cms.js"></script><script defer src="./portal-auth.js"></script></head><body><main class="management-entry"><section class="management-welcome"><img src="./app-icon-192.png" width="88" height="88" alt="Prefeitura de Manari"><p class="management-eyebrow">PREFEITURA MUNICIPAL DE MANARI</p><h1>Central de Gestão Municipal</h1><p>Acesso exclusivo dos responsáveis autorizados. Atualize as informações do seu setor e publique no Portal da Transparência.</p><button class="manari-admin-entry management-enter" type="button">Entrar no sistema</button><a href="https://www.manari.pe.gov.br/transparencia/responsaveis/">Solicitar acesso</a><a href="https://www.manari.pe.gov.br/" target="_blank" rel="noopener">Visitar o portal público</a><p class="management-note">As informações administrativas permanecem protegidas pelas permissões individuais.</p><noscript>Ative o JavaScript para entrar no sistema.</noscript></section><footer>Prefeitura de Manari • Gestão Municipal<br>Click Tecnologia</footer></main></body></html>';
// A prévia é para conferência visual, sem gravações acidentais pela interface.
const preview=process.env.CF_PAGES==='1'&&process.env.CF_PAGES_BRANCH==='proposta/guia-auditor-pntp';
if(preview){
 const guard="(()=>{const f=window.fetch.bind(window);window.fetch=(input,init)=>{const u=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.href);const method=String(init?.method||input?.method||'GET').toUpperCase();if(u.hostname.endsWith('.supabase.co')&&!['GET','HEAD','OPTIONS'].includes(method)&&!['/auth/v1/token','/auth/v1/logout'].includes(u.pathname))return Promise.resolve(new Response(JSON.stringify({message:'Prévia de conferência: gravações desativadas.'}),{status:403,headers:{'Content-Type':'application/json'}}));return f(input,init);};})();";
 fs.writeFileSync(path.join(out,'preview-guard.js'),guard);
 fs.writeFileSync(path.join(out,'index.html'),html.replace('<head>','<head><script src="./preview-guard.js"></script>').replace('<main class="management-entry">','<main class="management-entry"><p role="status" style="text-align:center;color:#714700">PRÉVIA PARA CONFERÊNCIA — somente leitura</p>'));
}else fs.writeFileSync(path.join(out,'index.html'),html);
fs.writeFileSync(path.join(out,'management.css'),[
 '*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:system-ui,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif}button,input,select,textarea{font:inherit}body{background:#f3f7f4;color:#17384f}.management-entry{min-height:100vh;display:grid;place-content:center;padding:24px;gap:20px}.management-welcome{max-width:460px;background:white;border:1px solid #dce7df;border-radius:22px;padding:34px;text-align:center;box-shadow:0 12px 36px #173e2d13}.management-welcome img{border-radius:16px}.management-eyebrow{font-size:11px;letter-spacing:.12em;font-weight:800;color:#0b5c39}.management-welcome h1{font-size:29px;line-height:1.15;margin:12px 0;color:#0b5c39}.management-welcome p{line-height:1.55;color:#526d60}.management-enter{display:block;width:100%;padding:14px;background:#09674f;color:white;border:0;border-radius:10px;font-weight:700;cursor:pointer;margin:20px 0 12px}.management-welcome a{display:block;margin:12px 0;color:#09674f}.management-note,footer{font-size:12px;color:#53695c;text-align:center}a:focus-visible,button:focus-visible{outline:3px solid #b28c36;outline-offset:3px}.mpa-card a{color:#09674f}.mpcms-row-actions a{align-self:center;color:#09674f}.mpa-card #mfAdminContent{margin-top:12px}.mpa-panel button{cursor:pointer}@media(max-width:480px){.management-welcome{padding:24px}.management-welcome h1{font-size:24px}}'
].join('\n'));
fs.writeFileSync(path.join(out,'_headers'),'/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Cache-Control: no-store\n');
for(const file of fs.readdirSync(out).filter(f=>f.endsWith('.js')))new vm.Script(fs.readFileSync(path.join(out,file),'utf8'),{filename:file});
console.log('Central independente: '+fs.readdirSync(out).length+' arquivos; scripts verificados.');
