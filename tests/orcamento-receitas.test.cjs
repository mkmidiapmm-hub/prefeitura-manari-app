'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=f=>fs.readFileSync('www/transparencia/'+f,'utf8');
test('receitas detalhadas próprias acessíveis pela central, orçamento e critérios 3.1/3.2',()=>{
 const link=/\/publicacoes\/\?modulo=receitas_detalhadas/;
 for(const f of ['index.html','orcamento/index.html','mapa/index.html'])assert.match(read(f),link);
 const map=read('mapa/index.html');
 for(const id of ['3.1','3.2']){const start=map.indexOf('id="criterio-'+id+'"');assert.ok(start>=0);assert.match(map.slice(start,map.indexOf('</article>',start)),link);}
});
test('orçamento exibe posição parcial e preserva corte histórico sem misturar bases',()=>{
 const s=read('orcamento/index.html');
 for(const term of ['17/12/2026','31/12/2026','239 registros','135.010.000,00','137.637.989,91','7.852.184,38','receitas-2026-11.csv','não é diretamente comparável','RREO e DCA'])assert.ok(s.toLowerCase().includes(term.toLowerCase()),term);
 assert.doesNotMatch(s,/PPA vigente 2026–2029 não localizado|Último exercício localizado: 2016|LOA atual não localizada/);
 for(const [law,mod] of [['306/2025','ppa'],['305/2025','ldo'],['307/2025','loa']]){assert.ok(s.includes(law));assert.ok(s.includes('modulo='+mod));}
});

test('empenhos de novembro/dezembro acessíveis na central, orçamento e guia de despesas',()=>{const link=/\/publicacoes\/\?modulo=despesas_detalhadas/;for(const f of ['index.html','orcamento/index.html','mapa/index.html'])assert.match(read(f),link);const m=read('mapa/index.html');for(const id of ['4.1','4.2','4.3']){const i=m.indexOf('id="criterio-'+id+'"');assert.ok(i>=0);assert.match(m.slice(i,m.indexOf('</article>',i)),link);}assert.match(m,/não contém identificação do processo ou objeto/);});
