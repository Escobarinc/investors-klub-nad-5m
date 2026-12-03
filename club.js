/* Private Capital Circle — členská zóna (fáze F1): přihlášení, registrace, hesla, investiční profil.
 *
 * Všechna volání jdou přes vlastní adresu webu /crm-api/club/pcc/… (Render Rewrite
 * /crm-api/* → https://clarix-crm.onrender.com/api/*), nikdy napřímo na clarix-crm.onrender.com.
 * Přihlášení drží CRM v HttpOnly cookie (pcc_member); web se na stav ptá přes GET /me.
 *
 * REŽIM: MODE = 'crm' (ostré přihlášení přes CRM, otestováno 30. 11. 2026).
 * Ukázkový režim bez CRM jde pro vývoj zapnout adresou ?klub=demo (platí do zavření karty).
 */
window.PCC_CLUB = (() => {
  'use strict';
  const BASE = '/crm-api/club/pcc';
  let MODE = 'crm';
  try {
    const q = new URLSearchParams(location.search).get('klub');
    if (q === 'crm' || q === 'demo') sessionStorage.setItem('pcc-klub-mode', q);
    MODE = sessionStorage.getItem('pcc-klub-mode') || MODE;
  } catch (e) { /* storage blocked */ }

  const DEMO_KEY = 'ik5m-access-granted';
  const DEMO_PROFILE = 'ik5m-investicni-profil';
  const EMAIL = 'info@privatecapitalcircle.cz';
  const TERMS_VERSION = '2.1'; // verze Podmínek používání a členství (podminky-pouzivani-a-clenstvi.html) – při změně podmínek zvýšit
  let csrf = '';
  let meCache;

  class ClubError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

  async function api(method, path, body) {
    const opts = { method, credentials: 'same-origin', headers: { Accept: 'application/json' } };
    if (method !== 'GET') {
      opts.headers['Content-Type'] = 'application/json';
      opts.headers['X-CSRF-Token'] = csrf || '1';
      opts.body = JSON.stringify(body || {});
    }
    let res;
    try { res = await fetch(BASE + path, opts); } catch (e) { throw new ClubError('Spojení se nepodařilo. Zkontrolujte připojení a zkuste to znovu.', 0); }
    let data = {};
    try { data = await res.json(); } catch (e) { /* prázdná odpověď */ }
    if (data && data.csrf) csrf = data.csrf;
    if (!res.ok) throw new ClubError((data && data.error) || 'Něco se nepovedlo. Zkuste to prosím znovu.', res.status);
    return data;
  }

  const demoMember = () => { try { return localStorage.getItem(DEMO_KEY) === '1'; } catch (e) { return false; } };
  const demoSet = (on) => { try { on ? localStorage.setItem(DEMO_KEY, '1') : localStorage.removeItem(DEMO_KEY); } catch (e) { /* storage blocked */ } };
  const pause = () => new Promise((r) => setTimeout(r, 250));

  /* Stav přihlášení: {jmeno, email, klub} nebo null. */
  async function me(fresh) {
    if (meCache !== undefined && !fresh) return meCache;
    if (MODE === 'demo') return (meCache = demoMember() ? { jmeno: 'Ukázkový člen', email: 'clen@ukazka.cz', klub: 'pcc', demo: true } : null);
    try { meCache = await api('GET', '/me'); } catch (e) { if (e.status === 401 || e.status === 403) meCache = null; else throw e; }
    return meCache;
  }

  async function login(email, heslo) {
    if (MODE === 'demo') { await pause(); if (!email || !heslo) throw new ClubError('Vyplňte e-mail a heslo.', 400); demoSet(true); meCache = undefined; return me(); }
    try { await api('POST', '/login', { email, heslo }); }
    catch (e) { if (e.status === 401 || e.status === 400 || e.status === 403) throw new ClubError('Nesprávný e-mail nebo heslo.', e.status); throw e; }
    meCache = undefined; return me(true);
  }

  async function logout() {
    meCache = null;
    if (MODE === 'demo') { demoSet(false); return; }
    try { await api('POST', '/logout'); } catch (e) { /* i tak odhlásit na webu */ }
  }

  async function invite(t) {
    if (MODE === 'demo') { await pause(); if (!t) throw new ClubError(`Odkaz už neplatí. Napište nám prosím na ${EMAIL}.`, 410); return { jmeno: 'Jan Novák (ukázka)', email: 'jan.novak@ukazka.cz' }; }
    try { return await api('GET', '/invite?t=' + encodeURIComponent(t)); }
    catch (e) { if (e.status >= 400 && e.status < 500) throw new ClubError(`${e.message && e.status !== 403 ? e.message : 'Odkaz už neplatí.'} Napište nám prosím na ${EMAIL}.`, e.status); throw e; }
  }

  async function register(t, heslo, souhlas) {
    if (MODE === 'demo') { await pause(); demoSet(true); meCache = undefined; return me(); }
    await api('POST', '/register', { t, heslo, souhlas_podminky: !!souhlas, podminky_verze: TERMS_VERSION });
    meCache = undefined; return me(true);
  }

  async function forgot(email) {
    if (MODE === 'demo') { await pause(); return; }
    try { await api('POST', '/password/forgot', { email }); } catch (e) { if (e.status === 0 || e.status >= 500) throw e; }
  }

  async function reset(t, heslo) {
    if (MODE === 'demo') { await pause(); if (!t) throw new ClubError(`Odkaz už neplatí. Požádejte o nový na stránce Zapomenuté heslo.`, 410); return; }
    try { await api('POST', '/password/reset', { t, heslo }); }
    catch (e) { if (e.status === 400 || e.status === 404 || e.status === 410) throw new ClubError(`${e.message || 'Odkaz už neplatí.'} Požádejte o nový na stránce Zapomenuté heslo.`, e.status); throw e; }
  }

  async function change(stare, nove) {
    if (MODE === 'demo') { await pause(); return; }
    await api('POST', '/password/change', { stare, nove });
  }

  /* Investiční profil: {qid: [odpovědi]} */
  async function getProfile() {
    if (MODE === 'demo') { try { const d = JSON.parse(localStorage.getItem(DEMO_PROFILE) || 'null'); return d ? { odpovedi: d.answers || {}, updated: d.updated } : { odpovedi: {} }; } catch (e) { return { odpovedi: {} }; } }
    const d = await api('GET', '/profile');
    return { odpovedi: d.odpovedi || {}, updated: d.created_at || d.updated || null };
  }

  async function saveProfile(odpovedi) {
    if (MODE === 'demo') { await pause(); try { localStorage.setItem(DEMO_PROFILE, JSON.stringify({ answers: odpovedi, done: true, updated: new Date().toISOString() })); } catch (e) { /* storage blocked */ } return; }
    await api('POST', '/profile', { odpovedi });
  }

  const checkPassword = (a, b) => (a.length < 10 ? 'Heslo musí mít aspoň 10 znaků.' : (b !== undefined && a !== b ? 'Hesla se neshodují.' : ''));

  return { mode: () => MODE, me, login, logout, invite, register, forgot, reset, change, getProfile, saveProfile, checkPassword, EMAIL };
})();
