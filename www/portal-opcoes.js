/* Ícones por assunto e resposta visual ao toque. Não altera destinos nem atrasa a navegação. */
(function (root) {
  'use strict';
  const ICONS = {
    moeda: '<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-.6-.9-1.700-1.300-3-1.300-1.700 0-3 .8-3 2.300 0 3.200 6 1.600 6 4.900 0 1.500-1.300 2.400-3 2.400-1.400 0-2.500-.5-3.100-1.500M12 5.500v13"/>',
    carteira: '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11v3"/><path d="M20 11.500h-4a2 2 0 0 0 0 4h4"/>',
    recibo: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    barras: '<path d="M4 20h16M7 20v-7M12 20V5M17 20v-10"/>',
    calendario: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    livro: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>',
    documento: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    contrato: '<path d="M6 3h8l4 4v6M6 3v18h6M14 3v4h4M9 11h5"/><path d="M14.500 20.500l1-3 4-4 2 2-4 4z"/>',
    martelo: '<path d="M13 4l6 6M10 7l6 6M11.500 5.500l6 6M13 10l-8 8 2 2 8-8M13 21h8"/>',
    escudo: '<path d="M12 3l8 3v6c0 5-3.400 8-8 9-4.600-1-8-4-8-9V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>',
    pessoas: '<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-4 2.500-6 6-6s6 2 6 6M16 5a3.500 3.500 0 0 1 0 6.500M17.500 14.300c2.300.7 3.500 2.600 3.500 5.700"/>',
    cracha: '<rect x="5" y="6" width="14" height="15" rx="2"/><path d="M10 6V3h4v3"/><circle cx="12" cy="12" r="2"/><path d="M8.500 18c.4-1.800 1.700-2.600 3.500-2.600s3.100.8 3.500 2.600"/>',
    mala: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V4h6v4M4 13h16"/>',
    obra: '<path d="M10 4h4l4 15H6zM8.500 10h7M7.200 14.500h9.600M3 20h18"/>',
    saude: '<path d="M12 20S4 15 4 9.500A4.200 4.200 0 0 1 12 7.500a4.200 4.200 0 0 1 8 2C20 15 12 20 12 20z"/><path d="M12 10v5M9.500 12.500h5"/>',
    remedio: '<rect x="3" y="8.500" width="18" height="7" rx="3.500" transform="rotate(-45 12 12)"/><path d="M9.500 9.500l5 5"/>',
    escola: '<path d="M12 5l10 5-10 5L2 10z"/><path d="M6 12.500V17c3.500 2.700 8.500 2.700 12 0v-4.500M22 10v5"/>',
    onibus: '<rect x="4" y="4" width="16" height="14" rx="2"/><path d="M4 11h16M12 4v7M7 18v2M17 18v2M7.500 14.500h.01M16.500 14.500h.01"/>',
    balao: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12.500h5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500h.01"/>',
    duvida: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.700 2.200c-.8.500-1.200 1-1.200 2M12 17h.01"/>',
    mapa: '<path d="M9 4L3 6.500v13L9 17l6 3 6-2.500v-13L15 7z"/><path d="M9 4v13M15 7v13"/>',
    dados: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.700 3.100 3 7 3s7-1.300 7-3V6M5 12c0 1.700 3.100 3 7 3s7-1.300 7-3"/>',
    troca: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
    estrela: '<path d="M12 4l2.500 5.200 5.500.8-4 4 1 5.700-5-2.700-5 2.700 1-5.700-4-4 5.500-.8z"/>',
    lupa: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l5 5"/>',
    loja: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M10 20v-5h4v5"/>',
    folha: '<path d="M5 19C4 10 10 5 20 4c0 10-5 16-13 15M5 21c1-5 4-8 9-10"/>',
    bola: '<circle cx="12" cy="12" r="9"/><path d="M12 8l3.500 2.500-1.300 4h-4.400l-1.300-4zM12 8V3.500M15.500 10.500l4.500-1.500M14.200 14.500l2.600 4M9.800 14.500l-2.600 4M8.500 10.500L4 9"/>',
    casa: '<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    cadeado: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>'
  };
  // A primeira regra que combinar define o ícone; as mais específicas vêm antes.
  const RULES = [[/desclassificad|lgpd|protecao de dados|classificad|acesso dos responsaveis/, 'cadeado'], [/radar|satisfacao/, 'estrela'], [/mapa|localizacao/, 'mapa'], [/perguntas/, 'duvida'], [/ouvidoria/, 'balao'], [/e-sic|acesso a informacao|regulamentacao da lai|lai \/|atendimento do sic/, 'info'], [/medicament/, 'remedio'], [/transporte|frota/, 'onibus'], [/conselho|comissao|audiencia/, 'pessoas'], [/saude|regulacao/, 'saude'], [/educacao|creche|fundeb|estagiari/, 'escola'], [/obra/, 'obra'], [/contracheque|folha|remunera|servidor/, 'recibo'], [/diaria|passage/, 'mala'], [/cargos|terceirizad|estrutura|secretaria/, 'cracha'], [/auditoria|controle interno|fisca(is|l) de|sancionad|autentic/, 'escudo'], [/concurso|selec/, 'pessoas'], [/contrato|aditivo|prorrogacao|convenio|acordo|termo de ajuste/, 'contrato'], [/licitac|dispensa|inexigib|registro de preco|edita/, 'martelo'], [/fornecedor/, 'loja'], [/emenda|transferencia|duodecimo|repasse|pnab|projeto/, 'troca'], [/renuncia|divida|receita|tribut/, 'moeda'], [/despesa|pagamento|empenho/, 'carteira'], [/rgf|rreo|relatorio|balancete|orcamento|estatistic/, 'barras'], [/ppa|ldo|loa|plano|planejamento|programa|plurianual|diretrizes|orcamentaria/, 'calendario'], [/decreto|portaria|^leis?\b|\blei\b|atos|diario oficial|recomenda/, 'livro'], [/dados|acervo|governo digital/, 'dados'], [/consultar|buscar|noticia/, 'lupa'], [/agricultura/, 'folha'], [/esporte/, 'bola'], [/assistencia/, 'pessoas'], [/patrimonio/, 'loja']];
  const norm = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const iconFor = label => { const n = norm(label); return (RULES.find(([r]) => r.test(n)) || [0, 'documento'])[1]; };
  if (typeof module !== 'undefined' && module.exports) { module.exports = { ICONS, iconFor }; return; }
  const doc = root.document;
  const svg = name => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || ICONS.documento) + '</svg>';
  function badge(host, name) { if (host) host.innerHTML = svg(name); }
  root.ManariOpcoes = { badge };
  function add(host, label, small, name) {
    if (!host || host.querySelector(':scope>.op-icon')) return;
    const s = doc.createElement('span'); s.className = 'op-icon' + (small ? ' op-small' : ''); s.setAttribute('aria-hidden', 'true'); s.innerHTML = svg(name || iconFor(label)); host.prepend(s);
  }
  function decorate(scope = doc) {
    scope.querySelectorAll('.subject-card').forEach(c => add(c, '', false, c.dataset.icone));
    scope.querySelectorAll('.block-badge').forEach(b => { if (!b.firstChild) badge(b, b.dataset.icone); });
    scope.querySelectorAll('.tp-bar [data-icone]').forEach(b => { if (!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', svg(b.dataset.icone)); });
    scope.querySelectorAll('.directory-card').forEach(c => add(c, c.querySelector('h4')?.textContent));
    scope.querySelectorAll('.essential-card').forEach(c => add(c, c.querySelector('h3')?.textContent + ' ' + c.querySelector('p')?.textContent));
    scope.querySelectorAll('.directory-shortcuts a').forEach(a => add(a, a.textContent, true));
    scope.querySelectorAll('.map-grid li,#module-list li').forEach(li => add(li, li.querySelector('a')?.textContent, true));
  }
  const still = root.matchMedia('(prefers-reduced-motion:reduce)');
  const OPTIONS = '.subject-card,.block-more,#directory-back,.tp-bar a,.tp-bar button,#tp-menu-links a,.directory-card,.directory-shortcuts a,.essential-card a,.map-grid a,#module-list a,.service-card,.popular-card,.secretaria-chip,.mobile-nav-btn,.menu-link,.primary-btn,.button-link,.document-link,.hero-link,.tabs button,.home-pub-tabs button,.home-pub-list a,.citizen-shortcuts a,[data-service]';
  function touch(el, x, y) {
    if (still.matches) return;
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const box = doc.createElement('span'), dot = doc.createElement('i'), size = Math.max(r.width, r.height) * 2.2;
    box.className = 'op-ripple'; box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
    dot.style.cssText = `left:${x - r.left}px;top:${y - r.top}px;width:${size}px;height:${size}px`; box.append(dot); doc.body.append(box); setTimeout(() => box.remove(), 550);
    el.classList.remove('op-press'); void el.offsetWidth; el.classList.add('op-press'); setTimeout(() => el.classList.remove('op-press'), 300);
  }
  doc.addEventListener('click', e => {
    const el = e.target.closest?.(OPTIONS); if (!el || el.closest('.mve-toolbar,.mpa-overlay,.mpcms-overlay')) return;
    const r = el.getBoundingClientRect(), keyboard = !e.clientX && !e.clientY; touch(el, keyboard ? r.left + r.width / 2 : e.clientX, keyboard ? r.top + r.height / 2 : e.clientY);
  }, { capture: true, passive: true });
  function start() {
    decorate();
    const list = doc.getElementById('module-list'); if (list) new MutationObserver(() => decorate(list)).observe(list, { childList: true, subtree: true });
    // Troca de seção dentro da página inicial.
    const view = doc.getElementById('mainView'); let route = root.location.hash;
    if (view && !doc.documentElement.hasAttribute('data-manari-motion')) new MutationObserver(() => { if (root.location.hash === route) return; route = root.location.hash; if (!still.matches) view.animate?.([{ opacity: 0, transform: 'translateX(26px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.7,.3,1)' }); }).observe(view, { childList: true });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})(typeof window !== 'undefined' ? window : globalThis);

/* Navegação das telas públicas da Transparência. */
(() => {
  if (typeof document === 'undefined' || !location.pathname.startsWith('/transparencia/')) return;
  function setup() {
    const bar = document.querySelector('nav.tp-bar,nav.tp-area-bar');
    if (!bar || document.getElementById('tp-return')) return;
    const home = '/transparencia/';
    const isPortal = url => {
      if (!url) return false;
      const u = new URL(url, location.href);
      return u.origin === location.origin && u.pathname.startsWith(home) && !u.pathname.startsWith(home+'gestao/');
    };
    const style = document.createElement('style');
    style.textContent = `
      #tp-return{display:flex;justify-content:center;gap:10px;padding:8px;background:#f1f6fd;border-bottom:1px solid #d5e1ef}
      body #tp-return a,body #mo-view a.tp-home-link{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 14px;min-height:44px;border-radius:9px;border:1px solid #adc4df;font:700 14px/1.2 system-ui;color:#173d7b;background:white;text-decoration:none}
      body #tp-return a:last-child{background:#173d7b;color:white;border-color:#173d7b}
      #tp-return svg{width:19px;height:19px;flex:none}
      body #tp-return a:hover,body #mo-view a.tp-home-link:hover{text-decoration:underline}
      body nav.tp-return-bar{grid-template-columns:repeat(4,minmax(0,1fr))!important}
      @media(max-width:650px){
        body nav.tp-return-bar :is(a,button){flex-direction:column!important;gap:3px!important;font-size:12px!important;padding:3px 0!important;min-height:44px}
        body #tp-return a{padding:0 9px;font-size:13px}
      }
      @media print{#tp-return{display:none}}
    `;
    document.head.append(style);
    const top = document.createElement('nav');
    top.id = 'tp-return';
    top.setAttribute('aria-label','Navegação do Portal da Transparência');
    const icon = path => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
    const back = document.createElement('a');
    back.href = home;
    back.innerHTML = icon('M20 12H4m7-7-7 7 7 7')+'Voltar';
    const start = document.createElement('a');
    start.href = home;
    start.innerHTML = icon('M3 10l9-7 9 7v11h-7v-7h-4v7H3Z')+'Início do Portal';
    top.append(back,start);
    const header = document.querySelector('header.tp-area-header,header.header');
    if (header) header.after(top); else document.body.prepend(top);
    const lower = back.cloneNode(true);
    bar.classList.add('tp-return-bar');
    const first = bar.querySelector('a');
    if (first) {
      first.href = home;
      first.setAttribute('aria-label','Início do Portal da Transparência');
      for (const node of first.childNodes) if (node.nodeType === 3 && node.textContent.trim()==='Início') node.textContent='Início do Portal';
    }
    bar.prepend(lower);
    function goBack(e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const nav = window.navigation;
      const previous = nav?.entries().find(item => item.index === nav.currentEntry.index - 1);
      const ref = document.referrer;
      if (history.state?.tpSearch || (nav ? isPortal(previous?.url) : isPortal(ref) && history.length > 1)) {
        e.preventDefault();
        history.back();
      } else if (isPortal(ref) && ref !== location.href) {
        e.preventDefault();
        location.assign(ref);
      }
    }
    back.onclick = lower.onclick = goBack;
    const close = document.getElementById('mo-close');
    if (close) {
      close.textContent = '← Voltar';
      const link = document.createElement('a');
      link.href = home;
      link.className = 'tp-home-link';
      link.textContent = 'Início do Portal';
      close.after(link);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',setup,{once:true});
  else setup();
})();
