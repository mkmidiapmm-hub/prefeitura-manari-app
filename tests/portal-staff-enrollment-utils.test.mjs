import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCpf } from '../www/portal-cpf-utils.mjs';
import { enrollmentInput, personalPasswordAllowed, enrollmentAvailable } from '../www/portal-staff-enrollment-utils.mjs';

const base = {name:'Pessoa de teste',cpf:'123.456.789-09',department:'financas',role:'manager'};
const validate = input => enrollmentInput(input, normalizeCpf);
const pending = {state:'pending',expiresAt:100};
const cases = [
 ['e-mail opcional',()=>assert.equal(validate(base)?.email,null)],
 ['e-mail normalizado',()=>assert.equal(validate({...base,email:' TESTE@EXAMPLE.INVALID '})?.email,'teste@example.invalid')],
 ['não oferece perfil master no cadastro setorial',()=>assert.equal(validate({...base,role:'admin'}),null)],
 ['CPF inválido',()=>assert.equal(validate({...base,cpf:'12345678900'}),null)],
 ['e-mail inválido',()=>assert.equal(validate({...base,email:'inválido'}),null)],
 ['setor obrigatório',()=>assert.equal(validate({...base,department:''}),null)],
 ['nome obrigatório',()=>assert.equal(validate({...base,name:''}),null)],
 ['senha pessoal válida',()=>assert.equal(personalPasswordAllowed('temporaria-123','pessoal-456','pessoal-456'),true)],
 ['senha provisória não pode ser reutilizada',()=>assert.equal(personalPasswordAllowed('temporaria-123','temporaria-123','temporaria-123'),false)],
 ['mínimo de oito caracteres',()=>assert.equal(personalPasswordAllowed('temporaria-123','curta','curta'),false)],
 ['confirmação da senha deve coincidir',()=>assert.equal(personalPasswordAllowed('temporaria-123','pessoal-456','pessoal-457'),false)],
 ['limite em bytes para bcrypt',()=>assert.equal(personalPasswordAllowed('temporaria-123','é'.repeat(37),'é'.repeat(37)),false)],
 ['cadastro pendente não expirado',()=>assert.equal(enrollmentAvailable(pending,99),true)],
 ['cadastro expirado no limite',()=>assert.equal(enrollmentAvailable(pending,100),false)],
 ['cadastro finalizado não reutilizável',()=>assert.equal(enrollmentAvailable({...pending,state:'completed'},99),false)],
 ['cadastro em processamento não reutilizável',()=>assert.equal(enrollmentAvailable({...pending,state:'claimed'},99),false)],
 ['cadastro inexistente',()=>assert.equal(enrollmentAvailable(null,99),false)]
];
for(const [name,fn] of cases)test(name,fn);
