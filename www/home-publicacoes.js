/* Publicações recentes na página inicial. */
(() => {
  'use strict';
  const P = window.ManariPublicacoes, host = document.getElementById('homePublicacoes'); if (!P || !host) return;
  const tabs = host.querySelector('.home-pub-tabs'), list = host.querySelector('.home-pub-list');
  const TABS = [
    { label: 'Atos normativos', modules: ['leis', 'decretos', 'portarias'], all: '/atos/', allLabel: 'Ver todos os atos', href: r => '/atos/?registro=' + encodeURIComponent(r.id) },
    { label: 'Licitações', modules: ['licitacoes'], all: '/transparencia/publicacoes/?modulo=licitacoes', allLabel: 'Ver licitações' },
    { label: 'Concursos e seleções', modules: ['concursos_selecoes'], all: '/transparencia/consultas/concursos/', allLabel: 'Ver concursos e seleções' }
  ];
  let rows = null, failed = false, current = 0;
  const buttons = TABS.map((t, i) => { const b = P.el('button', t.label); b.type = 'button'; b.onclick = () => { current = i; render(); }; tabs.append(b); return b; });
  function render() {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === current)));
    const t = TABS[current], items = P.newest((rows || []).filter(r => t.modules.includes(r.module))).slice(0, 5);
    const nodes = items.map(r => {
      const a = P.el('article'), href = t.href ? t.href(r) : P.safeUrl(r.file_url) || P.safeUrl(r.source_url) || t.all;
      a.append(P.el('time', r.catalog && !r.data?.date ? P.year(r) : P.brDate(P.recordDate(r))), P.link(r.title, href)); const s = r.data?.status_detail; if (s) a.append(P.el('small', s)); return a;
    });
    if (!items.length) nodes.push(P.el('p', failed ? 'Não foi possível carregar as publicações agora.' : rows ? 'Nenhuma publicação recente nesta área do portal.' : 'Carregando…'));
    nodes.push(P.link(t.allLabel + ' →', t.all, 'home-pub-all')); list.replaceChildren(...nodes);
  }
  render();
  Promise.all(TABS.map((t, i) => i === 0 ? P.acts(50) : P.list(t.modules, { limit: 50 }))).then(r => { rows = r.flat(); }).catch(() => { failed = true; }).then(render);
})();
