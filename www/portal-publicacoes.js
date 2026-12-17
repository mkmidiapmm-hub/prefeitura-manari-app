/* Leitura pública das publicações do portal (somente registros publicados). */
(function (root) {
  'use strict';
  const API = 'https://dxvqiiawthxwkypvsxci.supabase.co';
  const KEY = 'sb_publishable_Zno2VuYH9oev89OpttorUA_wzNb0EP6';
  const norm = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const recordDate = r => [r.data?.date, r.data?.opening_date, r.data?.reference_date, r.published_at].map(v => String(v || '').slice(0, 10)).find(v => /^\d{4}-\d{2}-\d{2}$/.test(v)) || '';
  const year = r => recordDate(r).slice(0, 4);
  const brDate = v => /^\d{4}-\d{2}-\d{2}/.test(v || '') ? String(v).slice(0, 10).split('-').reverse().join('/') : 'Não informada';
  const newest = rows => [...rows].sort((a, b) => recordDate(b).localeCompare(recordDate(a)) || String(b.data?.number || '').localeCompare(String(a.data?.number || ''), 'pt-BR', { numeric: true }));
  const csvCell = v => '"' + String(v ?? '').replace(/^\s*[=+@-]/, m => "'" + m).replaceAll('"', '""') + '"';
  const toCsv = (columns, rows) => '\ufeff' + [columns.map(c => csvCell(c.label)), ...rows.map(r => columns.map(c => csvCell(c.value(r))))].map(l => l.join(';')).join('\r\n');
  function safeUrl(value) {
    try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password ? u.href : null; } catch { return null; }
  }
  async function list(modules, { limit } = {}) {
    const rows = [];
    for (let offset = 0; ; offset += 1000) {
      const url = new URL(API + '/rest/v1/portal_records');
      url.search = new URLSearchParams({ select: 'id,module,title,summary,data,department,file_url,source_url,published_at,updated_at', module: 'in.(' + modules.join(',') + ')', status: 'eq.published', order: 'published_at.desc,id.asc', limit: String(limit || 1000), offset: String(offset) });
      const response = await fetch(url, { headers: { apikey: KEY }, cache: 'no-store', signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw Error('Consulta indisponível');
      const batch = await response.json();
      if (!Array.isArray(batch)) throw Error('Resposta inválida');
      rows.push(...batch);
      if (limit || batch.length < 1000) return rows;
    }
  }
  async function table(name, params) {
    const rows = [];
    for (let offset = 0; ; offset += 1000) {
      const url = new URL(API + '/rest/v1/' + name); url.search = new URLSearchParams({ ...params, limit: '1000', offset: String(offset) });
      const response = await fetch(url, { headers: { apikey: KEY }, cache: 'no-store', signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw Error('Consulta indisponível');
      const batch = await response.json(); rows.push(...batch); if (batch.length < 1000) return rows;
    }
  }
  const modules = () => table('portal_module_schemas', { select: 'module,title', active: 'eq.true', order: 'module' });
  const counts = () => table('portal_records', { select: 'module', status: 'eq.published', order: 'id' });
  // Leis já catalogadas no banco próprio antes do módulo de publicações.
  const fromLaw = l => { const n = String(l.law_number || ''), number = n.includes('/') ? n : n + '/' + l.year; return { id: 'lei-' + l.id, module: 'leis', title: 'Lei Municipal nº ' + number, summary: null, data: { number, date: l.law_date || '', ementa: l.subject || '' }, department: 'juridico', file_url: l.document_url, source_url: null, published_at: l.law_date || (l.year ? l.year + '-01-01' : ''), updated_at: l.updated_at, catalog: true }; };
  async function acts(limit) {
    const [records, laws] = await Promise.all([list(['leis', 'decretos', 'portarias'], limit ? { limit } : {}), table('app_laws', { select: 'id,year,law_number,law_date,subject,document_url,created_at,updated_at', active: 'eq.true', order: 'id' }).catch(() => [])]);
    const known = new Set(records.filter(r => r.module === 'leis').map(r => norm(r.data?.number)));
    return [...records, ...laws.map(fromLaw).filter(l => !known.has(norm(l.data.number)))];
  }
  async function rpc(name, params) {
    const response = await fetch(API + '/rest/v1/rpc/' + name, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(params), cache: 'no-store', signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw Error('Serviço indisponível');
    return response.json();
  }
  const formatCode = c => String(c || '').match(/.{1,4}/g)?.join('-') || '';
  function el(tag, text, className) {
    const node = root.document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function link(label, href, className) {
    const a = el('a', label, className); a.href = href;
    if (/^https?:/.test(href) && new URL(href).origin !== root.location.origin) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
  }
  function download(name, type, content) {
    const a = el('a'), url = URL.createObjectURL(new Blob([content], { type }));
    a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const api = { norm, recordDate, year, brDate, newest, csvCell, toCsv, safeUrl, list, fromLaw, acts, modules, counts, rpc, formatCode, el, link, download };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ManariPublicacoes = api;
})(typeof window !== 'undefined' ? window : globalThis);
