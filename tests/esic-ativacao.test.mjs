import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('serviços próprios abrem sem redirecionamento para W3D e sem aviso de homologação',()=>{
 const esic=read('www/esic/index.html'),ouv=read('www/ouvidoria/index.html');
 assert.doesNotMatch(esic,/location\.replace|Ambiente de homologação/);assert.doesNotMatch(ouv,/Ambiente de homologação/);
 assert.match(esic,/Canal oficial/);assert.match(ouv,/Canal oficial/);
 const gestao=read('www/transparencia/gestao/index.html');
 assert.match(gestao,/href="\/esic\/"[^>]*><h3>e-SIC/);assert.match(gestao,/href="\/ouvidoria\/"[^>]*><h3>Ouvidoria/);
});
test('configurações administrativas e autorização são separadas do atendimento',()=>{
 const html=read('www/esic/index.html'),js=read('www/esic/workflow-ui.mjs');
 assert.match(html,/id="workflow-admin-config"[^>]+hidden/);assert.match(html,/id="workflow-admin-mail"[^>]+hidden/);
 assert.match(js,/if\(!data\.administration\)return/);
 assert.match(read('www/esic/api.mjs'),/manari_can_attend.*p_service:'esic'/);
 assert.match(read('www/ouvidoria/app.mjs'),/manari_can_attend.*p_service:'ouvidoria'/);
});