(() => {
  const $ = id => document.getElementById(id), q = $('directory-query'), cards = [...document.querySelectorAll('.directory-card')], groups = [...document.querySelectorAll('.directory-group')];
  const norm = window.ManariServiceDirectory.norm, params = new URLSearchParams(location.search), mod = params.get('mod');
  const title = $('directory-title'), subtitle = title.nextElementSibling, home = [title.textContent, subtitle.textContent];
  let selected = null, rh = params.get('setor') === 'rh';
  // Três estados: assuntos (início), um assunto aberto (#assunto-…) ou resultado de busca.
  function current() { const id = location.hash.slice(1); return groups.find(g => g.id === id) || null; }
  function render(animate) {
    const text = norm(q.value), open = text ? null : current(), list = !text && !open && !rh;
    let count = 0;
    for (const card of cards) {
      const group = card.closest('.directory-group');
      card.hidden = text ? !norm(card.textContent + ' ' + group.querySelector('h3').textContent).includes(text) && card !== selected : open ? group !== open : rh ? !/^assunto-(rh|diarias)$/.test(group.id) : false;
      if (!card.hidden) count++;
    }
    for (const group of groups) { group.hidden = list || !group.querySelector('.directory-card:not([hidden])'); group.classList.toggle('single', group === open); }
    $('tp-acessos-rapidos').hidden = !list; $('directory-clear').hidden = !q.value;
    $('subjects').hidden = !list; $('tp-more').hidden = !list; $('directory-groups').hidden = list; $('directory-back').hidden = list; $('subjects-more').hidden = !list;
    title.textContent = text ? 'Resultado da busca' : open ? open.querySelector('h3').textContent : rh ? 'Recursos Humanos — RH' : home[0];
    subtitle.textContent = open ? open.dataset.descricao : list ? home[1] : '';
    $('breadcrumb-current').textContent = open ? 'Portal da Transparência / ' + title.textContent : 'Portal da Transparência';
    window.ManariOpcoes?.badge(document.querySelector('#consultar .block-badge'), open?.dataset.icone || (text ? 'lupa' : rh ? 'pessoas' : 'estrela'));
    $('directory-status').textContent = count + (count === 1 ? ' serviço disponível para consulta' : ' serviços disponíveis para consulta');
    $('directory-empty').hidden = count > 0;
    if (animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) (list ? $('subjects') : $('directory-groups')).animate?.([{ opacity: 0, transform: list ? 'translateX(-26px)' : 'translateX(26px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.7,.3,1)' });
  }
  function reset() { q.value = ''; selected = null; rh = false; }
  if (mod) {
    const d = window.ManariServiceDirectory.resolve(mod, new URL('../index.html', location.href));
    if (mod === 'esic' || (mod === 'ouvidoria' && !d.id)) { location.replace(d.url); return; }
    const c = d.id && cards.find(x => x.id === d.id);
    if (c) { selected = c; c.classList.add('directory-selected'); q.value = c.querySelector('h4').textContent; } else if (!d.id) q.value = params.get('q') || '';
  } else q.value = params.get('q') || '';
  function showResults() {
    render(true);
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    $('consultar').scrollIntoView({ block: 'start' });
  }
  $('directory-search').onsubmit = e => { e.preventDefault(); showResults(); };
  document.querySelectorAll('.tp-suggest [data-query]').forEach(button => button.addEventListener('click', () => {
    selected = null; rh = false; q.value = button.dataset.query; showResults();
  }));
  q.addEventListener('input', () => { selected = null; render(); });
  const leave = () => { reset(); if (location.hash.startsWith('#assunto-')) history.pushState(null, '', location.pathname); render(true); };
  $('directory-clear').onclick = () => { leave(); q.focus({ preventScroll: true }); };
  $('directory-back').onclick = () => { leave(); title.tabIndex = -1; title.focus({ preventScroll: true }); $('consultar').scrollIntoView(); };
  addEventListener('popstate', () => render(true));
  addEventListener('hashchange', () => { if (current()) { reset(); title.tabIndex = -1; title.focus({ preventScroll: true }); } render(true); if (current()) $('consultar').scrollIntoView(); });
  const menu = $('tp-menu'), links = $('tp-menu-links');
  document.querySelectorAll('.header nav a,.subject-card').forEach(a => { const l = document.createElement('a'); l.href = a.getAttribute('href'); l.textContent = a.querySelector('h3')?.textContent || a.textContent; if (a.target) { l.target = a.target; l.rel = a.rel; } links.append(l); });
  links.addEventListener('click', () => menu.close());
  $('tp-menu-open').onclick = () => menu.showModal(); $('tp-menu-close').onclick = () => menu.close();
  menu.addEventListener('click', e => { if (e.target === menu) menu.close(); });
  $('tp-search').onclick = () => { $('directory-search').scrollIntoView({ block: 'center' }); q.focus({ preventScroll: true }); };
  render(); if ($('subjects').hidden) requestAnimationFrame(() => $('consultar').scrollIntoView());
})();

// Sem suporte ao diálogo, os links continuam abrindo diretamente na origem.
(() => {
  // data-sector-request preserva a rota pública /cidadao/servidor no roteador legado, inclusive na nova aba.
  const viewer = document.getElementById('mo-view');
  if (!viewer?.showModal) return;
  const close = viewer.querySelector('button');
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => viewer.querySelector('iframe')?.remove());
  for (const link of document.querySelectorAll('a[data-municipio]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
      const frame = document.createElement('iframe');
      frame.title = link.dataset.municipio + ' · Município Online';
      viewer.querySelector('h2').textContent = link.dataset.municipio;
      viewer.querySelector('a').href = link.href;
      viewer.showModal();
      event.preventDefault();
      const status = viewer.querySelector('[role=status]');
      status.hidden = false;
      frame.addEventListener('load', () => { status.hidden = true; }, { once: true });
      frame.src = link.href;
      viewer.append(frame);
    });
  }
})();
