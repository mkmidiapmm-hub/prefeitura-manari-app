const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const blobHash = bytes => crypto.createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');

// Rebuild the original JavaScript from the extracted images. Matching its Git
// hash proves that this change preserved every function, text and image byte.
const manifest = JSON.parse(read('www/assets/embedded/manifest.json'));
const optimized = read('www/app.js');
let original = optimized;
for (const asset of manifest.assets) {
  const bytes = fs.readFileSync(path.join(root, asset.path));
  assert.equal(bytes.length, asset.bytes);
  assert.equal(blobHash(bytes), asset.sha);
  original = original.replaceAll(asset.path.slice(4), `data:image/${asset.format};base64,${bytes.toString('base64')}`);
}
assert.equal(blobHash(Buffer.from(original)), manifest.original_app_git_sha);
assert.equal(Buffer.byteLength(original), manifest.original_app_bytes);
assert.ok(Buffer.byteLength(optimized) < manifest.original_app_bytes * .03);

// Keep layout requests unresolved: the feed and administrative controls must
// still load, and an older worker's paint gate must be released immediately.
const appended = [], ids = new Map();
const gate = {remove(){ids.delete('manari-first-paint-gate');}};
ids.set('manari-first-paint-gate', gate);
const pending = new Promise(() => {});
const win = {
  ManariPortalEditor:{ready:pending},
  ManariHomeImageLock:{ready:pending}
};
const append = node => {appended.push(node); node.onload?.();};
const document = {
  readyState:'complete',
  body:{classList:{contains(){return false;},remove(){}},appendChild:append},
  head:{appendChild:append},
  getElementById:id=>ids.get(id)||null,
  querySelector:()=>null,
  querySelectorAll:()=>[],
  addEventListener(){},
  createElement:tag=>({tagName:tag,setAttribute(){},addEventListener(){}})
};
vm.runInNewContext(read('www/sidebar-menu.js'), {window:win,document});
assert.equal(ids.has('manari-first-paint-gate'), false);
assert.ok(appended.some(n=>n.src?.startsWith('portal-feed.js?')));
assert.ok(appended.some(n=>n.src?.startsWith('portal-auth.js?')));
assert.ok(!appended.some(n=>/visibility:hidden/.test(n.textContent||'')));

(async () => {
  const listeners = {}, saved = new Map();
  let network = 0;
  const cache = {
    async match(request){return saved.get(request.url)?.clone();},
    async put(request,response){saved.set(request.url,response.clone());}
  };
  const context = vm.createContext({URL,Response,Headers,
    caches:{async open(){return cache;}},
    async fetch(){network++;return new Response('image bytes');},
    self:{registration:{scope:'https://www.manari.pe.gov.br/'},location:{origin:'https://www.manari.pe.gov.br'},addEventListener(name,handler){listeners[name]=handler;}}
  });
  vm.runInContext(read('www/service-worker.js'),context);
  const asset = manifest.assets.find(a=>a.path.startsWith('www/assets/embedded/'));
  const request = {method:'GET',mode:'no-cors',url:'https://www.manari.pe.gov.br/'+asset.path.slice(4)};
  for(let i=0;i<2;i++){
    let response;
    listeners.fetch({request,respondWith(promise){response=promise;}});
    assert.equal(await (await response).text(),'image bytes');
  }
  assert.equal(network,1,'Uma imagem com nome baseado no conteúdo deve usar o cache na segunda visita');
  const html = '<!doctype html><html><head></head><body><main>Portal</main></body></html>';
  const response = await context.prepareResponse({url:'https://www.manari.pe.gov.br/',mode:'navigate'},new Response(html,{headers:{'content-type':'text/html'}}));
  const prepared = await response.text();
  assert.ok(!prepared.includes('visibility:hidden'));
  assert.ok(prepared.includes('sidebar-menu.js'));
  console.log('OK: conteúdo e imagens idênticos; início sem esperar a rede de layout; cache de imagens e navegação preservados.');
})().catch(error=>{console.error(error);process.exitCode=1;});
