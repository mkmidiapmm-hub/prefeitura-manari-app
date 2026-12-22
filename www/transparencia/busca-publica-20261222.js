(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const box = $('global-search-results'), list = $('global-search-list'), status = $('global-search-status'), more = $('global-search-more');
  if (!box || !list || !status || !more) return;
  const SIZE = 25;
  let sequence = 0, controller, query = '', offset = 0;
  function clear() {
    sequence++; controller?.abort(); controller = null; query = ''; offset = 0;
    box.hidden = true; list.replaceChildren(); more.hidden = true; status.textContent = '';
  }
  function create(tag, text, cls) {
    const node = document.createElement(tag); if (text) node.textContent = text; if (cls) node.className = cls; return node;
  }
  function link(row) {
    const id = row.record_id;
    if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[a-z][a-z0-9_]{1,50}$/.test(row.module)) return '';
    if (row.module === 'decretos') return '/decretos/?registro=' + encodeURIComponent(id) + '#registro-' + encodeURIComponent(id);
    if (['leis','portarias'].includes(row.module)) return '/atos/?tipo=' + row.module + '&registro=' + encodeURIComponent(id);
    return '/transparencia/publicacoes/?modulo=' + row.module + '&registro=' + encodeURIComponent(id);
  }
  async function fetchPage() {
    const current = ++sequence; controller?.abort(); controller = new AbortController();
    const requested = query, skip = offset;
    more.hidden = true; status.textContent = skip ? 'Carregando mais registros…' : 'Pesquisando os registros publicados…';
    try {
      const cfg = window.MANARI_PUBLIC_CONFIG;
      if (!cfg?.supabaseUrl || !cfg?.supabaseAnonKey) throw Error('Configuração indisponível');
      const response = await fetch(cfg.supabaseUrl + '/rest/v1/rpc/portal_global_search', {
        method:'POST', headers:{apikey:cfg.supabaseAnonKey,'Content-Type':'application/json'},
        body:JSON.stringify({p_query:requested,p_offset:skip,p_limit:SIZE}), signal:controller.signal, cache:'no-store'
      });
      if (!response.ok) throw Error('Pesquisa indisponível');
      const data = await response.json();
      if (current !== sequence) return;
      if (!Array.isArray(data)) throw Error('Resposta inválida');
      const total = Number(data[0]?.total ?? skip);
      for (const row of data) {
        const href = link(row); if (!href) continue;
        const card = create('article','','global-search-item');
        card.append(create('p',row.module_title + (row.reference_year ? ' · ' + row.reference_year : ''),'global-search-category'));
        const title = create('h4'); const a = create('a', row.title || 'Registro público'); a.href = href; title.append(a); card.append(title);
        const action = create('a','Abrir registro e documentos →','global-search-link'); action.href = href; card.append(action); list.append(card);
      }
      offset = skip + data.length;
      status.textContent = total ? total.toLocaleString('pt-BR') + (total === 1 ? ' registro localizado' : ' registros localizados') + ' · exibindo ' + offset.toLocaleString('pt-BR') : 'Nenhum registro localizado nos dados indexados. Consulte também os serviços e as fontes oficiais.';
      more.hidden = offset >= total || data.length < SIZE || offset >= 50000;
    } catch (error) {
      if (current !== sequence || error.name === 'AbortError') return;
      status.textContent = 'Não foi possível concluir a busca nos registros agora. Tente novamente.';
      more.textContent = 'Tentar novamente'; more.hidden = false;
    }
  }
  function search(value) {
    clear(); query = String(value || '').trim(); if (!query) return;
    box.hidden = false; more.textContent = 'Mostrar mais resultados';
    if (query.length < 2 || query.length > 120) { status.textContent = 'Digite de 2 a 120 caracteres para pesquisar.'; return; }
    if (/@|\d{3}[. -]?\d{3}[. -]?\d{3}[-. ]?\d{2}/.test(query)) {status.textContent = 'Por segurança, pesquise por nome, assunto ou número de ato, sem CPF ou e-mail.'; return;}
    if (!/[\p{L}\p{N}]{2}/u.test(query)) {status.textContent = 'Digite palavras ou números para pesquisar.'; return;}
    fetchPage();
  }
  more.addEventListener('click', () => {more.textContent = 'Mostrar mais resultados'; fetchPage();});
  window.ManariGlobalSearch = {search,clear};
})();
