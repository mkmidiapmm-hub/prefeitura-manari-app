(() => {
  'use strict';
  const P = window.ManariPublicacoes, $ = id => document.getElementById(id);
  const AREAS = { administracao: 'Administração', financas: 'Finanças', licitacoes: 'Licitações e Contratos', rh: 'Recursos Humanos', obras: 'Infraestrutura e Obras', infraestrutura: 'Infraestrutura e Obras', juridico: 'Jurídico', ouvidoria: 'Ouvidoria', controle_interno: 'Controle Interno', educacao: 'Educação', saude: 'Saúde', assistencia: 'Assistência Social', agricultura: 'Agricultura', esportes: 'Esportes', transportes: 'Transportes', tributacao: 'Tributos', mulher: 'Mulher' };
  const area = r => AREAS[r.department] || (r.department ? String(r.department).replaceAll('_', ' ') : 'Outros');
  const name = r => r.data?.service_name || r.title;
  const DETAILS = [['requirements', 'Requisitos e documentos'], ['steps', 'Como solicitar'], ['deadline', 'Prazo de atendimento'], ['contact', 'Contato']];
  let records = [], shown = [], loading = false;
  function card(r) {
    const a = P.el('article', null, 'decree'); a.id = 'registro-' + r.id;
    a.append(P.el('span', area(r), 'tag'), P.el('h2', name(r)));
    const about = r.data?.description || r.summary; if (about) a.append(P.el('p', about, 'ementa'));
    const dl = P.el('dl'); for (const [key, label] of DETAILS) if (r.data?.[key]) dl.append(P.el('dt', label), P.el('dd', r.data[key]));
    if (dl.children.length) a.append(dl);
    const file = P.safeUrl(r.file_url), source = P.safeUrl(r.source_url);
    if (file || source) { const x = P.el('div', null, 'actions'); if (file) x.append(P.link('Abrir documento', file, 'document-link')); if (source && source !== file) x.append(P.link('Acessar serviço ou fonte', source)); a.append(x); }
    a.append(P.el('p', 'Atualizado em ' + P.brDate(r.updated_at || r.published_at), 'copy-note')); return a;
  }
  function render() {
    const q = P.norm($('search').value), chosen = $('area').value;
    shown = records.filter(r => (!chosen || area(r) === chosen) && (!q || P.norm([name(r), r.summary, ...Object.values(r.data || {})].join(' ')).includes(q)));
    $('status').textContent = shown.length === 1 ? '1 serviço encontrado.' : `${shown.length} serviços encontrados.`;
    $('results').replaceChildren(...shown.map(card));
    if (!shown.length) $('results').append(P.el('p', records.length ? 'Nenhum serviço corresponde à busca.' : 'A Carta de Serviços ainda está sendo preenchida pelas secretarias.', 'empty'));
    $('csv').disabled = $('json').disabled = !shown.length;
  }
  async function load() {
    if (loading) return; loading = true; $('refresh').disabled = true; $('results').setAttribute('aria-busy', 'true');
    $('status').classList.remove('error'); $('status').textContent = 'Carregando serviços…';
    try {
      records = (await P.list(['carta_servicos'])).sort((a, b) => name(a).localeCompare(name(b), 'pt-BR'));
      const keep = $('area').value;
      $('area').replaceChildren(new Option('Todas as áreas', ''), ...[...new Set(records.map(area))].sort((a, b) => a.localeCompare(b, 'pt-BR')).map(v => new Option(v, v)));
      $('area').value = keep; if ($('area').selectedIndex < 0) $('area').value = ''; render();
    } catch {
      records = []; shown = []; $('results').replaceChildren(); $('csv').disabled = $('json').disabled = true;
      $('status').textContent = 'Não foi possível carregar os serviços. Toque em Atualizar para tentar novamente.'; $('status').classList.add('error');
    } finally { loading = false; $('refresh').disabled = false; $('results').setAttribute('aria-busy', 'false'); }
  }
  const columns = [['Serviço', name], ['Área', area], ['Descrição', r => r.data?.description || r.summary], ...DETAILS.map(([k, l]) => [l, r => r.data?.[k]])].map(([label, value]) => ({ label, value }));
  $('csv').onclick = () => P.download('carta-de-servicos.csv', 'text/csv;charset=utf-8', P.toCsv(columns, shown));
  $('json').onclick = () => P.download('carta-de-servicos.json', 'application/json', JSON.stringify(shown, null, 2));
  $('filters').onsubmit = e => { e.preventDefault(); if (!loading) render(); };
  $('search').oninput = $('area').onchange = () => { if (!loading) render(); };
  $('refresh').onclick = load; void load();
})();
