/* Entrada da área administrativa no Portal da Transparência. As permissões são conferidas no banco. */
(() => {
  'use strict';
  window.MANARI_CONFIG = { ...window.MANARI_PUBLIC_CONFIG, mediaBucket: 'manari-media', authRedirectUrl: 'https://lokojhow.github.io/prefeitura-manari-app/www/index.html' };
  addEventListener('DOMContentLoaded', () => {
    document.getElementById('gestao-enter').onclick = () => window.ManariPortalAuth.open();
    if (!new URLSearchParams(location.search).has('portal_invite')) window.ManariPortalAuth.open();
  });
})();
