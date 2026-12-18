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
 assert.match(auth,/href="\/cadastro\.html">Criar minha conta</);
});
