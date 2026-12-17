(() => {
  'use strict';
  const P = window.ManariPublicacoes, $ = id => document.getElementById(id);
  const TYPES = { leis: 'LEI MUNICIPAL', decretos: 'DECRETO MUNICIPAL', portarias: 'PORTARIA' };
  const MESSAGES = {
    valido: 'Autêntico: este ato está publicado no portal e não mudou desde a emissão do código.',
    alterado: 'Atenção: o registro foi alterado depois da emissão deste código. Abaixo está a versão da época; consulte a atual.',
    retirado: 'Este código é válido, mas o ato não está mais publicado no portal.',
    nao_encontrado: 'Código não encontrado. Confira os 16 caracteres e tente novamente.'
  };
  async function check() {
    const code = $('code').value.replace(/[^0-9a-f]/gi, ''), button = $('check').querySelector('button');
    $('results').replaceChildren(); $('status').classList.remove('error');
    if (code.length !== 16) { $('status').textContent = MESSAGES.nao_encontrado; $('status').classList.add('error'); return; }
    button.disabled = true; $('status').textContent = 'Verificando…';
    try {
      const r = await P.rpc('manari_autenticidade_verificar', { p_code: code }), d = r.document;
      $('status').textContent = MESSAGES[r.status] || MESSAGES.nao_encontrado; $('status').classList.toggle('error', r.status !== 'valido');
      if (d) {
        const a = P.el('article', null, 'decree'), actions = P.el('div', null, 'actions'), file = P.safeUrl(d.file_url);
        a.append(P.el('span', TYPES[d.module] || 'ATO', 'tag'), P.el('h2', d.title), P.el('p', `Número: ${d.number || 'Não informado'} · Data do documento: ${P.brDate(d.date)}`, 'metadata'));
        if (d.ementa) a.append(P.el('p', d.ementa, 'ementa'));
        a.append(P.el('p', 'Código emitido em ' + new Date(r.issued_at).toLocaleString('pt-BR', { timeZone: 'America/Recife' }), 'copy-note'));
        if (file) actions.append(P.link('Abrir documento', file, 'document-link'));
        actions.append(P.link('Ver publicação atual', '/atos/?registro=' + encodeURIComponent(r.record_id))); a.append(actions); $('results').append(a);
      }
    } catch { $('status').textContent = 'Não foi possível verificar agora. Tente novamente.'; $('status').classList.add('error'); }
    finally { button.disabled = false; }
  }
  $('check').onsubmit = e => { e.preventDefault(); void check(); };
  const given = new URLSearchParams(location.search).get('codigo'); if (given) { $('code').value = given.slice(0, 40); void check(); }
})();
