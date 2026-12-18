import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceUrl,onRequest} from '../functions/api/tce-despesas.js';
const p=s=>new URLSearchParams(s);
test('repasse do TCE-PE aceita só ano e mês de Manari',()=>{
 const now=new Date('2026-12-18T12:00:00Z');
 assert.equal(sourceUrl(p('ano=2025&mes=3'),now),'https://sistemas.tcepe.tc.br/DadosAbertos/DespesasMunicipais!json?CODIGO_MUNICIPIO=P180&ANOREFERENCIA=2025&MESREFERENCIA=3');
 for(const q of ['ano=2025','mes=3','ano=2012&mes=1','ano=2027&mes=1','ano=2025&mes=13','ano=2025&mes=0','ano=2025&mes=1.5','ano=x&mes=1','ano=2025&mes=1&CODIGO_MUNICIPIO=0001','ano=2025&mes=1&url=https://exemplo.com'])assert.equal(sourceUrl(p(q),now),null,q);
});
test('repasse recusa outros métodos e parâmetros inválidos',async()=>{
 assert.equal((await onRequest({request:new Request('https://x/api/tce-despesas?ano=2025&mes=1',{method:'POST'})})).status,405);
 assert.equal((await onRequest({request:new Request('https://x/api/tce-despesas?ano=1999&mes=1')})).status,400);
});
import fs from 'node:fs';
test('repasse está nas rotas das funções e fora do cache do aplicativo',()=>{
 assert.ok(JSON.parse(fs.readFileSync('www/_routes.json','utf8')).include.includes('/api/tce-despesas'));
 assert.match(fs.readFileSync('www/service-worker.js','utf8'),/'\/api\/tce-despesas'/);
});
