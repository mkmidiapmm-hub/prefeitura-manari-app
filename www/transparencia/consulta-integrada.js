(() => {
  'use strict';
  const viewer = document.getElementById('mo-view');
  if (!viewer?.showModal) return; // sem suporte, preserva os links originais
  const title = document.getElementById('mo-title');
  const help = document.getElementById('mo-help');
  const helpToggle = document.getElementById('mo-help-toggle');
  const close = document.getElementById('mo-close');
  const external = document.getElementById('mo-external');
  const status = viewer.querySelector('.mo-status');
  const statusText = document.getElementById('mo-status-text');
  const spinner = viewer.querySelector('.mo-spinner');
  let activeFrame = null, timer = null;

  const stopTimer = () => { if (timer !== null) window.clearTimeout(timer); timer = null; };
  const setHelp = open => { help.hidden = !open; helpToggle.setAttribute('aria-expanded', String(open)); };
  function clear() {
    stopTimer();
    activeFrame?.remove();
    activeFrame = null;
    external.removeAttribute('href');
    status.hidden = true;
    setHelp(false);
  }
  helpToggle.addEventListener('click', () => setHelp(help.hidden));
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', clear);

  // Só as consultas públicas explicitamente marcadas, nunca telas de login,
  // arquivos, fontes documentais ou links de outros domínios.
  const allowed = link => {
    try {
      const url = new URL(link.href);
      return url.protocol === 'https:' &&
        ['municipioonline.com.br', 'www.municipioonline.com.br'].includes(url.hostname) &&
        url.pathname.startsWith('/pe/prefeitura/manari/cidadao/');
    } catch { return false; }
  };

  for (const link of document.querySelectorAll('a[data-municipio]')) {
    if (!allowed(link)) continue;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button || viewer.open) return;
      event.preventDefault();
      clear();
      const name = link.dataset.municipio.trim() || 'Consulta pública';
      title.textContent = name;
      external.href = link.href;
      setHelp(false);
      statusText.textContent = 'Carregando consulta…';
      spinner.hidden = false;
      status.hidden = false;
      const frame = document.createElement('iframe');
      frame.title = name;
      activeFrame = frame;
      frame.addEventListener('load', () => {
        if (activeFrame !== frame) return;
        stopTimer();
        // Carregamento completo não garante dados (a origem pode bloquear o quadro).
        // A opção de ajuda continua acessível em todos os casos.
        status.hidden = true;
      }, { once: true });
      frame.addEventListener('error', () => {
        if (activeFrame !== frame) return;
        stopTimer();
        spinner.hidden = true;
        statusText.textContent = 'Não foi possível carregar a consulta. Use Ajuda para tentar outra forma de acesso.';
        status.hidden = false;
      }, { once: true });
      frame.src = link.href;
      viewer.showModal();
      viewer.append(frame);
      timer = window.setTimeout(() => {
        if (activeFrame !== frame) return;
        spinner.hidden = true;
        statusText.textContent = 'A consulta está demorando. Se necessário, use Ajuda.';
      }, 12000);
    });
  }
})();
