(() => {
  'use strict';
  const P = window.ManariPublicacoes, $ = id => document.getElementById(id);
  const TYPES = { leis: ['Leis', 'LEI MUNICIPAL'], decretos: ['Decretos', 'DECRETO MUNICIPAL'], portarias: ['Portarias', 'PORTARIA'] };
  const params = new URLSearchParams(location.search), requested = params.get('registro');
  let type = Object.hasOwn(TYPES, params.get('tipo')) ? params.get('tipo') : '', records = [], shown = [], loading = false;
  const buttons = [['', 'Todos'], ...Object.entries(TYPES).map(([k, v]) => [k, v[0]])].map(([key, label]) => {
    const b = P.el('button', label); b.type = 'button'; b.dataset.type = key;
    b.onclick = () => { type = key; if (!loading) render(); else mark(); }; $('types').append(b); return b;
  });
  const mark = () => { buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.type === type))); const name=document.querySelector('.tp-area-name'); if(name) name.textContent=type ? TYPES[type][0] : 'Atos normativos'; };
  function card(r) {
    const a = P.el('article', null, 'decree'); a.id = 'registro-' + r.id;
    a.append(P.el('span', TYPES[r.module][1], 'tag'), P.el('h2', r.title), P.el('p', `Número: ${r.data?.number || 'Não informado'} · Data do documento: ${P.brDate(r.data?.date)}`, 'metadata'));
    if (r.data?.ementa) a.append(P.el('p', r.data.ementa, 'ementa'));
    if (r.summary) a.append(P.el('p', r.summary, 'copy-note'));
    const actions = P.el('div', null, 'actions'), file = P.safeUrl(r.file_url), source = P.safeUrl(r.source_url);
    if (file) actions.append(P.link('Abrir documento', file, 'document-link'));
    if (source && source !== file) actions.append(P.link('Fonte oficial', source));
    actions.append(P.link('Link deste ato', '?registro=' + encodeURIComponent(r.id) + '#' + a.id));
    const proof = P.el('button', 'Código de autenticidade', 'proof-button'), result = P.el('p', null, 'copy-note'); proof.type = 'button'; result.setAttribute('role', 'status');
    proof.onclick = async () => {
      proof.disabled = true; result.textContent = 'Gerando código…';
      try { const r2 = await P.rpc('manari_autenticidade_emitir', { p_record: r.id }); const code = P.formatCode(r2.code); result.replaceChildren('Código: ', P.el('strong', code), ' · ', P.link('Conferir autenticidade', '/autenticidade/?codigo=' + encodeURIComponent(code))); }
      catch { result.textContent = 'Não foi possível gerar o código agora. Tente novamente.'; proof.disabled = false; }
    };
    if (!r.catalog) actions.append(proof); a.append(actions, result); return a;
  }
  function render() {
    mark();
    const q = P.norm($('search').value), y = $('year').value;
    shown = records.filter(r => (!type || r.module === type) && (!y || P.year(r) === y) && (!q || P.norm([r.title, r.data?.number, r.data?.ementa, r.summary].join(' ')).includes(q)));
    $('status').textContent = shown.length === 1 ? '1 ato encontrado.' : `${shown.length} atos encontrados.`;
    $('results').replaceChildren(...shown.map(card));
    if (!shown.length) $('results').append(P.el('p', records.some(r => !type || r.module === type) ? 'Nenhum ato corresponde à busca.' : 'Ainda não há atos deste tipo publicados aqui. Consulte os atos anteriores abaixo.', 'empty'));
    $('csv').disabled = $('json').disabled = !shown.length;
  }
  async function load() {
    if (loading) return; loading = true; $('refresh').disabled = true; $('results').setAttribute('aria-busy', 'true');
    $('status').classList.remove('error'); $('status').textContent = 'Carregando atos…';
    try {
      records = P.newest(await P.acts());
      const keep = $('year').value;
      $('year').replaceChildren(new Option('Todos os anos', ''), ...[...new Set(records.map(P.year).filter(Boolean))].sort().reverse().map(y => new Option(y, y)));
      $('year').value = keep; if ($('year').selectedIndex < 0) $('year').value = '';
      render(); if (requested) document.getElementById('registro-' + requested)?.scrollIntoView({ block: 'start' });
    } catch {
      records = []; shown = []; $('results').replaceChildren(); $('csv').disabled = $('json').disabled = true;
      $('status').textContent = 'Não foi possível carregar os atos. Toque em Atualizar para tentar novamente.'; $('status').classList.add('error');
    } finally { loading = false; $('refresh').disabled = false; $('results').setAttribute('aria-busy', 'false'); }
  }
  const columns = [['Tipo', r => TYPES[r.module][0]], ['Número', r => r.data?.number], ['Data', r => r.data?.date], ['Título', r => r.title], ['Ementa', r => r.data?.ementa], ['Documento', r => r.file_url], ['Fonte', r => r.source_url]].map(([label, value]) => ({ label, value }));
  $('csv').onclick = () => P.download('atos-normativos.csv', 'text/csv;charset=utf-8', P.toCsv(columns, shown));
  $('json').onclick = () => P.download('atos-normativos.json', 'application/json', JSON.stringify(shown, null, 2));
  $('filters').onsubmit = e => { e.preventDefault(); if (!loading) render(); };
  $('search').oninput = $('year').onchange = () => { if (!loading) render(); };
  $('refresh').onclick = load; mark(); void load();
})();
