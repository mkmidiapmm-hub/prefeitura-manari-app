(() => {
  'use strict';
  const P = window.ManariPublicacoes, $ = id => document.getElementById(id);
  const DETAILS = [['competencies', 'Competências'], ['address', 'Endereço'], ['hours', 'Horário de atendimento'], ['legal_basis', 'Norma da estrutura']];
  let records = [], loading = false;
  function card(r) {
    const d = r.data || {}, a = P.el('article', null, 'decree'); a.id = 'registro-' + r.id;
    if (d.parent) a.append(P.el('span', d.parent, 'tag'));
    a.append(P.el('h2', d.unit || r.title)); if (d.manager) a.append(P.el('p', 'Responsável: ' + d.manager, 'metadata'));
    const dl = P.el('dl'); for (const [k, l] of DETAILS) if (d[k]) dl.append(P.el('dt', l), P.el('dd', d[k])); if (dl.children.length) a.append(dl);
    const x = P.el('div', null, 'actions'), tel = String(d.phone || '').replace(/[^0-9+]/g, ''), file = P.safeUrl(r.file_url);
    if (tel) x.append(P.link('Ligar: ' + d.phone, 'tel:' + tel)); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email || '')) x.append(P.link(d.email, 'mailto:' + d.email)); if (file) x.append(P.link('Organograma ou documento', file, 'document-link'));
    if (x.children.length) a.append(x); a.append(P.el('p', 'Atualizado em ' + P.brDate(r.updated_at || r.published_at), 'copy-note')); return a;
  }
  function render() {
    const q = P.norm($('search').value), shown = records.filter(r => !q || P.norm([r.title, ...Object.values(r.data || {})].join(' ')).includes(q));
    $('results').replaceChildren(...shown.map(card)); $('status').textContent = shown.length === 1 ? '1 unidade encontrada.' : `${shown.length} unidades encontradas.`;
    if (!shown.length) { const p = P.el('p', records.length ? 'Nenhuma unidade corresponde à busca.' : 'Os dados de responsáveis e contatos ainda estão sendo preenchidos. Atendimento geral: 0800-666-9090.', 'empty'); $('results').append(p); }
  }
  async function load() {
    if (loading) return; loading = true; $('refresh').disabled = true; $('results').setAttribute('aria-busy', 'true'); $('status').classList.remove('error'); $('status').textContent = 'Carregando secretarias…';
    try { const name = r => r.data?.unit || r.title; records = (await P.list(['estrutura'])).sort((a, b) => name(a).localeCompare(name(b), 'pt-BR')); render(); }
    catch { records = []; $('results').replaceChildren(); $('status').textContent = 'Não foi possível carregar as secretarias. Toque em Atualizar.'; $('status').classList.add('error'); }
    finally { loading = false; $('refresh').disabled = false; $('results').setAttribute('aria-busy', 'false'); }
  }
  $('filters').onsubmit = e => e.preventDefault(); $('search').oninput = () => { if (!loading) render(); }; $('refresh').onclick = load; void load();
})();
