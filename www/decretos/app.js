(() => {
  'use strict';
  // Compatibilidade com o carregamento antigo, enquanto o service worker é atualizado.
  document.getElementById('manari-first-paint-gate')?.remove();
  const API = 'https://dxvqiiawthxwkypvsxci.supabase.co';
  const PUBLIC_KEY = 'sb_publishable_Zno2VuYH9oev89OpttorUA_wzNb0EP6';
  const $ = id => document.getElementById(id);
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const requestedId = new URLSearchParams(location.search).get('registro');
  let records = [];
  let loading = false;
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function safeUrl(value) {
    try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : null; } catch { return null; }
  }
  function year(record) {
    return String(record.data?.date || '').slice(0, 4) || String(record.data?.number || '').match(/\/(\d{4})$/)?.[1] || '';
  }
  function date(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return 'Não informada';
    return value.split('-').reverse().join('/');
  }
  function documentLink(label, href) {
    const link = element('a', label, 'document-link');
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  function render() {
    const query = normalize($('search').value.trim());
    const chosenYear = $('year').value;
    const filtered = records.filter(record => (!chosenYear || year(record) === chosenYear) && (!query || normalize([record.title, record.data?.number, record.data?.ementa, record.summary].join(' ')).includes(query)));
    $('results').replaceChildren();
    $('status').textContent = `${filtered.length} decreto${filtered.length === 1 ? '' : 's'} encontrado${filtered.length === 1 ? '' : 's'}.`;
    if (!filtered.length) $('results').append(element('p', records.length ? 'Nenhum decreto corresponde à busca. Experimente outro número, ano ou assunto.' : 'Nenhum decreto publicado até o momento.', 'empty'));
    for (const record of filtered) {
      const card = element('article', null, 'decree');
      card.id = 'registro-' + record.id;
      card.append(element('span', 'DECRETO MUNICIPAL', 'tag'), element('h2', record.title), element('p', `Número: ${record.data?.number || 'Não informado'} · Data do documento: ${date(record.data?.date)}`, 'metadata'));
      if (record.data?.ementa) card.append(element('p', record.data.ementa, 'ementa'));
      if (record.summary) card.append(element('p', record.summary, 'copy-note'));
      const actions = element('div', null, 'actions');
      const file = safeUrl(record.file_url);
      const source = safeUrl(record.source_url);
      const isImage = file && /\.(?:jpe?g|png|webp)(?:[?#]|$)/i.test(file);
      if (file) actions.append(documentLink(isImage ? 'Abrir cópia em imagem' : 'Abrir / baixar documento', file));
      if (source && source !== file) actions.append(documentLink('Consultar fonte oficial', source));
      const permalink = element('a', 'Link deste decreto');
      permalink.href = '?registro=' + encodeURIComponent(record.id) + '#' + card.id;
      actions.append(permalink);
      card.append(actions);
      if (isImage) {
        const preview = element('details', null, 'preview');
        const image = element('img');
        image.src = file;
        image.alt = `Cópia em imagem do Decreto Municipal nº ${record.data?.number || ''}`;
        image.loading = 'lazy';
        preview.append(element('summary', 'Visualizar documento nesta página'), image);
        card.append(preview);
      }
      $('results').append(card);
    }
  }
  async function load() {
    if (loading) return;
    loading = true;
    $('refresh').disabled = true;
    $('results').setAttribute('aria-busy', 'true');
    $('status').classList.remove('error');
    $('status').textContent = 'Carregando decretos…';
    try {
      const rows = [];
      for (let offset = 0; ; offset += 1000) {
        const url = new URL(API + '/rest/v1/portal_records');
        url.search = new URLSearchParams({select:'id,title,summary,data,file_url,source_url,published_at', module:'eq.decretos', status:'eq.published', order:'published_at.desc,id.asc', limit:'1000', offset:String(offset)});
        const response = await fetch(url, {headers:{apikey:PUBLIC_KEY}, cache:'no-store', signal:AbortSignal.timeout(20000)});
        if (!response.ok) throw Error('Consulta indisponível');
        const batch = await response.json();
        if (!Array.isArray(batch)) throw Error('Resposta inválida');
        rows.push(...batch);
        if (batch.length < 1000) break;
      }
      records = rows.sort((a, b) => String(b.data?.date || '').localeCompare(String(a.data?.date || '')) || String(b.data?.number || '').localeCompare(String(a.data?.number || ''), 'pt-BR', {numeric:true}));
      const selectedYear = $('year').value;
      $('year').replaceChildren(element('option', 'Todos os anos'));
      $('year').firstChild.value = '';
      for (const value of [...new Set(records.map(year).filter(Boolean))].sort().reverse()) { const option = element('option', value); option.value = value; $('year').append(option); }
      $('year').value = selectedYear;
      render();
      if (requestedId) document.getElementById('registro-' + requestedId)?.scrollIntoView({block:'start'});
    } catch {
      $('results').replaceChildren();
      $('status').textContent = 'Não foi possível carregar os decretos. Toque em Atualizar para tentar novamente.';
      $('status').classList.add('error');
    } finally {
      loading = false;
      $('refresh').disabled = false;
      $('results').setAttribute('aria-busy', 'false');
    }
  }
  $('filters').addEventListener('submit', event => {event.preventDefault(); if (!loading) render();});
  $('search').addEventListener('input', () => {if (!loading) render();});
  $('year').addEventListener('change', () => {if (!loading) render();});
  $('refresh').addEventListener('click', load);
  void load();
})();
