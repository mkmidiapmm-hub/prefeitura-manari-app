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
    // O cabeçalho conserva a faixa oficial e acompanha o assunto aberto.
    const brandTitle = document.querySelector('.tp-brand-title');
    const brandName = brandTitle?.querySelector('.tp-brand-name');
    const brandKicker = brandTitle?.querySelector('.tp-brand-kicker');
    if (brandName && brandKicker) {
      const name = list ? 'TRANSPARÊNCIA' : title.textContent.toLocaleUpperCase('pt-BR');
      brandName.textContent = name;
      brandKicker.hidden = !list;
      brandTitle.classList.toggle('tp-area-selected', !list);
      brandTitle.classList.toggle('is-very-long', !list && name.length > 39);
      const accessible = document.querySelector('.tp-art-brand .sr-only');
      if (accessible) accessible.textContent = 'Prefeitura de Manari — ' + (list ? 'Portal da Transparência' : title.textContent);
    }
    $('breadcrumb-current').textContent = open ? 'Portal da Transparência / ' + title.textContent : 'Portal da Transparência';
    window.ManariOpcoes?.badge(document.querySelector('#consultar .block-badge'), open?.dataset.icone || (text ? 'lupa' : rh ? 'pessoas' : 'estrela'));
    $('directory-status').textContent = count + (count === 1 ? ' serviço disponível para consulta' : ' serviços disponíveis para consulta');
    $('directory-empty').hidden = count > 0;
    if (animate && !document.documentElement.hasAttribute('data-manari-motion') && !matchMedia('(prefers-reduced-motion:reduce)').matches) (list ? $('subjects') : $('directory-groups')).animate?.([{ opacity: 0, transform: list ? 'translateX(-26px)' : 'translateX(26px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.7,.3,1)' });
  }
  function reset() { window.ManariGlobalSearch?.clear(); q.value = ''; selected = null; rh = false; }
  if (mod) {
    const d = window.ManariServiceDirectory.resolve(mod, new URL('../index.html', location.href));
    if (mod === 'esic' || (mod === 'ouvidoria' && !d.id)) { location.replace(d.url); return; }
    const c = d.id && cards.find(x => x.id === d.id);
    if (c) { selected = c; c.classList.add('directory-selected'); q.value = c.querySelector('h4').textContent; } else if (!d.id) q.value = params.get('q') || '';
  } else q.value = params.get('q') || '';
  // Uma entrada por busca, sem colocar o texto digitado na URL.
  function rememberSearch(submitted) {
    if (!q.value.trim()) return;
    const old = history.state?.tpSearch;
    const method = !old || (old.submitted && old.value !== q.value) ? 'pushState' : 'replaceState';
    history[method]({tpSearch:{value:q.value, submitted}}, '', location.pathname);
  }
  function showResults() {
    rememberSearch(true);
    render(true);
    window.ManariGlobalSearch?.search(q.value);
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    $('consultar').scrollIntoView({ block: 'start' });
  }
  $('directory-search').onsubmit = e => { e.preventDefault(); showResults(); };
  document.querySelectorAll('.tp-suggest [data-query]').forEach(button => button.addEventListener('click', () => {
    selected = null; rh = false; q.value = button.dataset.query; showResults();
  }));
  q.addEventListener('input', () => {
    if (q.value.trim()) rememberSearch(false);
    else if (history.state?.tpSearch) history.replaceState(null,'',location.pathname);
    window.ManariGlobalSearch?.clear(); selected = null; render(); });
  const leave = () => { reset(); if (location.hash || location.search || history.state?.tpSearch) history.pushState(null, '', location.pathname); render(true); };
  // O início pode ter a mesma URL que os resultados. Limpe a busca sem recarregar o estado anterior.
  document.addEventListener('click', e => {
    const link = e.target.closest?.('#tp-return a:last-child, .tp-bar a[aria-label="Início do Portal da Transparência"], #mo-view .tp-home-link');
    if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    if ($('mo-view')?.open) $('mo-view').close();
    leave();
    window.scrollTo({top:0,behavior:'instant'});
    link.blur();
  });
  $('directory-clear').onclick = () => { leave(); q.focus({ preventScroll: true }); };
  $('directory-back').onclick = () => { leave(); title.tabIndex = -1; title.focus({ preventScroll: true }); $('consultar').scrollIntoView(); };
  function restore() {
    reset();
    const search = history.state?.tpSearch;
    const url = new URLSearchParams(location.search);
    rh = url.get('setor') === 'rh';
    q.value = search?.value || url.get('q') || '';
    render(true);
    if (search?.submitted || (!search && q.value)) window.ManariGlobalSearch?.search(q.value);
  }
  addEventListener('popstate', restore);
  addEventListener('hashchange', () => { if (current()) { reset(); title.tabIndex = -1; title.focus({ preventScroll: true }); } render(true); if (current()) $('consultar').scrollIntoView(); });
  const menu = $('tp-menu'), links = $('tp-menu-links');
  document.querySelectorAll('.header nav a,.subject-card').forEach(a => { const l = document.createElement('a'); l.href = a.getAttribute('href'); l.textContent = a.querySelector('h3')?.textContent || a.textContent; if (a.target) { l.target = a.target; l.rel = a.rel; } links.append(l); });
  links.addEventListener('click', () => menu.close());
  $('tp-menu-open').onclick = () => menu.showModal(); $('tp-menu-close').onclick = () => menu.close();
  menu.addEventListener('click', e => { if (e.target === menu) menu.close(); });
  $('tp-search').onclick = () => { $('directory-search').scrollIntoView({ block: 'center' }); q.focus({ preventScroll: true }); };
  if (history.state?.tpSearch) restore(); else render(); if (params.get('q') && !mod) window.ManariGlobalSearch?.search(q.value); if ($('subjects').hidden) requestAnimationFrame(() => $('consultar').scrollIntoView());
})();
