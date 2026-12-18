const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
test('a pessoa cria a própria conta e depois envia o pedido de acesso',()=>{
 const js=read('www/cadastro.js'),html=read('www/cadastro.html');
 assert.match(html,/name="password" autocomplete="new-password" required minlength="8"/);
 assert.match(html,/name="password_confirm"/);
 assert.ok(js.indexOf('auth.signUp(')>0&&js.indexOf('auth.signUp(')<js.indexOf("from('portal_access_requests').insert"),'conta antes do pedido');
 assert.doesNotMatch(js,/password[^;]*insert\(payload/,'a senha não vai para a tabela de pedidos');
 assert.ok(!/password/.test(js.slice(js.indexOf('const payload='),js.indexOf('};',js.indexOf('const payload=')))),'payload sem senha');
 assert.match(js,/identities/,'trata e-mail que já tinha conta');
});
test('o administrador só aprova: o acesso é liberado sem link de convite',()=>{
 const sql=read('database/portal-self-signup.sql'),req=read('www/portal-access-requests.js'),auth=read('www/portal-auth.js');
 assert.match(sql,/function portal_private\.grant_portal_access/);
 assert.match(sql,/not public\.is_portal_admin\(\)/);
 assert.match(sql,/s=portal_private\.grant_portal_access\(r\.email,r\.full_name,p_department,p_role\)/);
 assert.doesNotMatch(sql.slice(sql.indexOf('review_access_request')),/admin_create_portal_invite/);
 assert.match(req,/Aprovar e liberar acesso/);
 assert.match(auth,/rpc\('admin_grant_portal_access'/);
 assert.match(auth,/data-tab="signup"/);
});

test('tela de entrada: criar conta envia o pedido e mostra a espera pela autorização',()=>{
 const auth=read('www/portal-auth.js');
 const form=auth.slice(auth.indexOf('async function signupForm('),auth.indexOf('function renderCitizen('));
 assert.ok(form.indexOf('auth.signUp(')>0&&form.indexOf('auth.signUp(')<form.indexOf("from('portal_access_requests').insert(payload)"));
 const payload=form.slice(form.indexOf('const payload='),form.indexOf('};',form.indexOf('const payload=')));
 assert.doesNotMatch(payload,/password/);
 assert.match(form,/name="consent" required/);
 assert.match(auth,/Aguardando autorização/);
 assert.match(auth,/data-recheck/);
});
test('o administrador recebe aviso de pedidos pendentes',()=>{
 const req=read('www/portal-access-requests.js'),auth=read('www/portal-auth.js');
 assert.match(req,/count:'exact',head:true\}\)\.eq\('status','pending'\)/);
 assert.match(req,/Ver e autorizar/);
 assert.match(auth,/pendingRequests=count\|\|0/);
});
test('o aviso de pedidos some ou diminui depois de aprovar ou recusar',()=>{
 const req=read('www/portal-access-requests.js');
 assert.match(req,/await list\(\);await refreshNotice\(\)/);
 assert.match(req,/if\(!n\)\{note\?\.remove\(\);badge\?\.remove\(\)/);
});
