const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
test('entrada por CSS local mantém conteúdo acessível desde o primeiro quadro',()=>{
 const css=read('www/manari-motion.css');
 assert.match(css,/@view-transition\s*\{\s*navigation:\s*none/);
 assert.doesNotMatch(css,/navigation:\s*auto|::view-transition|opacity:\s*0(?:[; }])|animation-delay|animation-fill-mode|animation-timeline|will-change\s*:/);
 assert.match(css,/from\s*\{\s*opacity:\s*\.42;\s*translate:\s*0 14px/);
 assert.match(css,/animation:\s*manari-enter 460ms/);
 assert.match(css,/animation:\s*manari-option 420ms/);
 assert.match(css,/prefers-reduced-motion:\s*no-preference/);
 assert.match(css,/#subjects:not\(\[hidden\]\)>\.subject-card:nth-child\(-n\+8\)/);
 assert.match(css,/\.directory-group\.single:not\(\[hidden\]\)/);
 assert.match(css,/#tp-menu\[open\] #tp-menu-links>a:nth-child\(-n\+8\)/);
 assert.match(css,/#mainView \.hero-copy/);
 assert.match(css,/#manariFeed:not\(\[hidden\]\)/);
});
test('recurso antigo em cache não usa DOM, eventos, observadores, timers ou rede',()=>{
 const script=read('www/manari-motion.js');
 const sandbox=new Proxy({}, {get(){throw Error('Acesso a recurso global')},set(){throw Error('Alteração global')}});
 assert.doesNotThrow(()=>vm.runInNewContext(script,sandbox));
 assert.equal(script.replace(/^\/\/.*$/gm,'').trim(),'');
});
test('47 páginas públicas usam somente CSS v2; gestão e contracheque preservados',()=>{
 function walk(root){return fs.readdirSync(root,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(root,e.name)):[path.join(root,e.name)])}
 const pages=walk('www').filter(p=>p.endsWith('.html')&&read(p).includes('data-manari-motion'));
 assert.equal(pages.length,47);
 for(const p of pages){const h=read(p);assert.match(h,/manari-motion\.css\?v=2/);assert.doesNotMatch(h,/manari-motion\.js|manari-motion\.css\?v=1/);assert(!p.includes('/gestao/')&&!p.includes('/contracheque/'))}
 assert.doesNotMatch(read('www/transparencia/gestao/index.html'),/data-manari-motion|manari-motion/);
 const sw=read('www/service-worker.js');assert.match(sw,/manari-v7-24-logos-secretarias/);assert.match(sw,/'manari-motion.css'/);assert.doesNotMatch(sw,/'manari-motion.js'/);
});
