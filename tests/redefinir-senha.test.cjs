const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('www/portal-auth.js','utf8');
test('login e convite oferecem "Esqueci minha senha" sem enviar o formulário',()=>{
 const buttons=source.match(/<button class="mpa-btn secondary" type="button" data-forgot>Esqueci minha senha<\/button>/g)||[];
 assert.equal(buttons.length,2);
 assert.match(source,/resetPasswordForEmail\(email,\{redirectTo:getRecoveryRedirectUrl\(\)\}\)/);
 assert.match(source,/auth\.updateUser\(\{password\}\)/);
 assert.match(source,/event==='PASSWORD_RECOVERY'/);
});
test('o retorno do e-mail de recuperação fica no portal e só preserva o convite',()=>{
 const piece=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
 const helper=piece(' function getEmailRedirectUrl(){',' async function getClient(){')+piece(' function getRecoveryRedirectUrl(){',' async function requestPasswordReset(');
 const run=href=>{const c={URL,CFG:{authRedirectUrl:'https://lokojhow.github.io/prefeitura-manari-app/www/index.html'},location:{href}};vm.createContext(c);vm.runInContext(helper+';result=getRecoveryRedirectUrl()',c);return c.result};
 const invite='12345678-1234-1234-1234-123456789012';
 assert.equal(run('https://www.manari.pe.gov.br/transparencia/gestao/?portal_invite='+invite+'&redirect_to=https://evil.test#access_token=x'),'https://www.manari.pe.gov.br/transparencia/gestao/?portal_invite='+invite);
 assert.equal(run('https://www.manari.pe.gov.br/transparencia/gestao/?portal_invite=invalido'),'https://www.manari.pe.gov.br/transparencia/gestao/');
 assert.equal(run('http://localhost:3000/'),'https://lokojhow.github.io/prefeitura-manari-app/www/index.html');
});
test('a tela de nova senha não é sobreposta por outras telas',()=>{
 assert.match(source,/async function render\(forceCentral=false\)\{if\(recoveryMode\)return showRecovery\(\);/);
 assert.match(source,/async function acceptInviteIfPresent\(\)\{if\(recoveryMode\)\{showRecovery\(\);return true\}/);
 assert.match(source,/minlength="8" autocomplete="new-password"/);
});
