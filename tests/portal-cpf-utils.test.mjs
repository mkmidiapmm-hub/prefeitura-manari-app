import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCpf, parseStaffLogin } from '../www/portal-cpf-utils.mjs';

const cases = [
  ['CPF formatado', () => assert.equal(normalizeCpf('123.456.789-09'),'12345678909')],
  ['CPF sem máscara', () => assert.equal(normalizeCpf('12345678909'),'12345678909')],
  ['Dígitos incorretos', () => assert.equal(normalizeCpf('12345678900'),null)],
  ['Zeros repetidos', () => assert.equal(normalizeCpf('00000000000'),null)],
  ['Uns repetidos', () => assert.equal(normalizeCpf('11111111111'),null)],
  ['CPF incompleto', () => assert.equal(normalizeCpf('1234567890'),null)],
  ['Prefixo indevido', () => assert.equal(normalizeCpf('abc12345678909'),null)],
  ['Sufixo indevido', () => assert.equal(normalizeCpf('123.456.789-09x'),null)],
  ['Login por e-mail', () => assert.deepEqual(parseStaffLogin(' STAFF@EXAMPLE.INVALID '),{kind:'email',identifier:'staff@example.invalid'})],
  ['Login por CPF', () => assert.deepEqual(parseStaffLogin('123.456.789-09'),{kind:'cpf',identifier:'12345678909'})],
  ['Login CPF inválido', () => assert.equal(parseStaffLogin('123.456.789-00'),null)],
  ['Login vazio', () => assert.equal(parseStaffLogin(''),null)]
];
for (const [name,fn] of cases) test(name,fn);
