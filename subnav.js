/* Private Capital Circle — hlavička na podstránkách: stav člena (menu / Login / Odhlásit) a mobilní menu.
   Potřebuje club.js (načíst dřív). */
(() => {
  'use strict';
  // Stav přihlášení z CRM (club.js → GET /me); v ukázkovém režimu z prohlížeče.
  const setMember = (member) => {
    document.body.classList.toggle('access-locked', !member);
    document.body.classList.toggle('is-member', member);
  };
  setMember(false);
  if (window.PCC_CLUB) window.PCC_CLUB.me().then((m) => setMember(!!m)).catch(() => setMember(false));

  document.querySelectorAll('.js-logout').forEach((b) => b.addEventListener('click', async () => {
    if (window.PCC_CLUB) await window.PCC_CLUB.logout();
    location.href = 'index.html';
  }));

  const toggle = document.getElementById('menu-toggle');
  const menu = document.getElementById('main-nav');
  if (!toggle || !menu) return;
  const close = () => { menu.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Otevřít navigaci'); };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Zavřít navigaci' : 'Otevřít navigaci');
  });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target) && !toggle.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  addEventListener('resize', () => { if (innerWidth > 820) close(); });
})();
