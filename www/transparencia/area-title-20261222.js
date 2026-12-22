// A consulta genérica usa o título do catálogo e o atualiza com o título oficial carregado.
(() => {
  const title = document.querySelector('.tp-area-name');
  const heading = document.querySelector('main h1');
  if (!title || !heading) return;
  const key = new URLSearchParams(location.search).get('modulo');
  const catalogTitle = window.ManariTransparencyCatalog?.modules.find(m => m.module === key)?.title;
  const update = () => {
    const value = (heading.textContent === 'Publicações da Prefeitura' && catalogTitle
      ? catalogTitle : heading.textContent).trim();
    if (!value) return;
    title.textContent = value;
    title.classList.toggle('is-long', value.length > 21);
    title.classList.toggle('is-very-long', value.length > 39);
  };
  update();
  new MutationObserver(update).observe(heading, { childList: true, subtree: true, characterData: true });
})();
