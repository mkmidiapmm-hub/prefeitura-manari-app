const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const listeners = {};
const context = vm.createContext({
  URL, Response, Headers,
  self: {
    registration: {scope: 'https://www.manari.pe.gov.br/'},
    location: {origin: 'https://www.manari.pe.gov.br'},
    addEventListener(name, handler) {listeners[name] = handler;}
  }
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../www/service-worker.js'), 'utf8'), context);

(async () => {
  const html = '<!doctype html><html><head></head><body><main>Decretos municipais</main></body></html>';
  for (const route of ['/decretos', '/decretos/', '/decretos/?registro=117', '/decretos/index.html', '/decretos/app.js?v=2', '/decretos/documentos/decreto-117-2026-copia.jpg']) {
    const request = {method:'GET', mode:'navigate', url:'https://www.manari.pe.gov.br' + route};
    let intercepted = false;
    listeners.fetch({request, respondWith() {intercepted = true;}});
    assert.equal(intercepted, false, `A rota ${route} deve ser entregue diretamente pela rede`);
    const response = new Response(html, {headers:{'content-type':'text/html'}});
    assert.equal(await context.prepareResponse(request, response), response, `A rota ${route} deve preservar o documento`);
    assert.equal(await response.text(), html);
  }
  const homepage = await context.prepareResponse({url:'https://www.manari.pe.gov.br/', mode:'navigate'}, new Response(html, {headers:{'content-type':'text/html'}}));
  assert.match(await homepage.text(), /sidebar-menu\.js/, 'O carregamento existente da página inicial deve ser preservado');
  console.log('OK: decretos e anexos independentes; carregamento da página inicial preservado.');
})().catch(error => {console.error(error); process.exitCode = 1;});
