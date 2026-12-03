const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../www/portal-feed.js'), 'utf8');
const boot = 'window.ManariFeed={home,admin,refresh:load,renderSector};mount();';
assert.ok(source.includes(boot));
const context = vm.createContext({
  URL,
  window:{addEventListener(){}},
  document:{addEventListener(){},querySelector(){return null;}}
});
vm.runInContext(source.replace(boot, 'window.testFeed={card,imageUrls};'), context);
const {card,imageUrls} = context.window.testFeed;
const first = 'https://www.manari.pe.gov.br/assets/feed/vaar-2027-habilitacao.png';
const second = 'https://www.manari.pe.gov.br/assets/feed/vaar-2027-explicacao.png';
const post = {id:'post-test',title:'Educação & qualidade',department_id:'educacao',body:'Texto de teste',image_url:first};
assert.deepEqual([...imageUrls(post)], [first], 'Publicações antigas mantêm sua imagem');
const multiple = {...post,image_urls:[first,second,second,'javascript:alert(1)','http://inseguro.example/img.png']};
assert.deepEqual([...imageUrls(multiple)], [first,second], 'Preserva a ordem e remove duplicatas e URLs inseguras');
const html = card(multiple);
assert.equal((html.match(/class="mf-media"/g)||[]).length, 2);
assert.ok(html.indexOf(first) < html.indexOf(second));
assert.ok(html.includes('Imagem 1 de 2') && html.includes('Imagem 2 de 2'));
assert.ok(html.includes('Educação &amp; qualidade'));
const video = card({...multiple,video_url:'https://example.com/video.mp4'});
assert.ok(video.includes('<video controls'));
assert.equal((video.match(/class="mf-media"/g)||[]).length, 0, 'Vídeos mantêm o comportamento existente');
console.log('OK: imagem única, duas imagens, ordem, segurança e vídeo.');
