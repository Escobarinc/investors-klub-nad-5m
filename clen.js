/* Private Capital Circle — stránky členské zóny: registrace, zapomenuté heslo, nové heslo, Můj účet.
   Logika podle body[data-page]; volání CRM přes club.js (window.PCC_CLUB). */
(() => {
  'use strict';
  const C = window.PCC_CLUB;
  const page = document.body.dataset.page;
  const $ = (id) => document.getElementById(id);
  const token = new URLSearchParams(location.search).get('t') || '';
  const EMAIL_RE = /^(?!\.)(?!.*\.\.)[A-Za-z0-9._%+-]+(?<!\.)@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
  if (!C) return;

  function setErr(form, id, msg) {
    const el = $(id); if (el) el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    const out = form.querySelector(`[data-error-for="${id}"]`); if (out) out.textContent = msg;
    return !msg;
  }
  function busy(form, on, text) {
    const btn = form.querySelector('button[type=submit]');
    if (btn) btn.disabled = on;
    const st = form.querySelector('.login-status');
    if (st) st.textContent = text || '';
  }
  document.addEventListener('input', (e) => {
    if (e.target.getAttribute && e.target.getAttribute('aria-invalid') === 'true') {
      e.target.setAttribute('aria-invalid', 'false');
      const out = document.querySelector(`[data-error-for="${e.target.id}"]`); if (out) out.textContent = '';
    }
  });
  const demoNote = (parent) => {
    if (C.mode() !== 'demo' || !parent) return;
    const p = document.createElement('p'); p.className = 'q-small'; p.textContent = 'Ukázkový režim: přihlášení zatím není napojené na CRM, nic se neodesílá.';
    parent.appendChild(p);
  };

  /* ---- Registrace (odkaz z pozvánky) ---- */
  if (page === 'registrace') {
    const form = $('reg-form');
    const invalid = (msg) => { $('reg-loading').hidden = true; form.hidden = true; const p = $('reg-invalid'); p.innerHTML = msg.replace(C.EMAIL, `<a href="mailto:${C.EMAIL}">${C.EMAIL}</a>`); p.hidden = false; };
    if (!token) invalid(`Odkaz pro registraci není úplný nebo už neplatí. Napište nám prosím na ${C.EMAIL}.`);
    else C.invite(token).then((d) => {
      $('reg-loading').hidden = true; form.hidden = false;
      $('reg-name').value = d.jmeno || ''; $('reg-email').value = d.email || '';
      demoNote(form);
      $('reg-pass').focus();
    }).catch((e) => invalid(e.message || `Odkaz už neplatí. Napište nám prosím na ${C.EMAIL}.`));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const a = $('reg-pass').value, b = $('reg-pass2').value;
      const ok = [setErr(form, 'reg-pass', C.checkPassword(a)), setErr(form, 'reg-pass2', a.length >= 10 && a !== b ? 'Hesla se neshodují.' : ''), setErr(form, 'reg-terms', $('reg-terms').checked ? '' : 'Pro dokončení registrace je potřeba souhlas s Podmínkami používání a členství.')].every(Boolean);
      if (!ok) { form.querySelector('[aria-invalid="true"]').focus(); return; }
      busy(form, true, 'Ukládám…');
      try { await C.register(token, a, true); location.href = 'index.html#klub'; }
      catch (ex) { busy(form, false, ex.message); }
    });
  }

  /* ---- Zapomenuté heslo ---- */
  if (page === 'zapomenute') {
    const form = $('forgot-form');
    demoNote(form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = $('forgot-email').value.trim();
      if (!setErr(form, 'forgot-email', EMAIL_RE.test(v) ? '' : 'Zadejte platný e-mail.')) { $('forgot-email').focus(); return; }
      busy(form, true, 'Odesílám…');
      try { await C.forgot(v); form.hidden = true; $('forgot-done').hidden = false; }
      catch (ex) { busy(form, false, ex.message); }
    });
  }

  /* ---- Nové heslo (odkaz z e-mailu) ---- */
  if (page === 'nove-heslo') {
    const form = $('reset-form');
    if (!token) { form.hidden = true; const p = $('reset-invalid'); p.innerHTML = 'Odkaz není úplný nebo už neplatí. <a href="zapomenute-heslo.html">Požádejte o nový</a>.'; p.hidden = false; }
    demoNote(form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const a = $('reset-pass').value, b = $('reset-pass2').value;
      const ok = [setErr(form, 'reset-pass', C.checkPassword(a)), setErr(form, 'reset-pass2', a.length >= 10 && a !== b ? 'Hesla se neshodují.' : '')].every(Boolean);
      if (!ok) { form.querySelector('[aria-invalid="true"]').focus(); return; }
      busy(form, true, 'Ukládám…');
      try { await C.reset(token, a); form.hidden = true; $('reset-done').hidden = false; }
      catch (ex) { busy(form, false, ex.message); }
    });
  }

  /* ---- Můj účet (jen pro přihlášené) ---- */
  if (page === 'ucet') {
    C.me().then((m) => {
      if (!m) { $('acc-locked').hidden = false; return; }
      $('acc-name').textContent = m.jmeno || '—';
      $('acc-email').textContent = m.email || '—';
      $('acc-body').hidden = false;
      demoNote($('pass-form'));
    }).catch(() => { $('acc-locked').hidden = false; });
    const form = $('pass-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const o = $('pass-old').value, a = $('pass-new').value, b = $('pass-new2').value;
      const ok = [setErr(form, 'pass-old', o ? '' : 'Zadejte současné heslo.'), setErr(form, 'pass-new', C.checkPassword(a)), setErr(form, 'pass-new2', a.length >= 10 && a !== b ? 'Hesla se neshodují.' : '')].every(Boolean);
      if (!ok) { form.querySelector('[aria-invalid="true"]').focus(); return; }
      busy(form, true, 'Ukládám…');
      try { await C.change(o, a); form.reset(); busy(form, false, 'Heslo je změněné.'); }
      catch (ex) { busy(form, false, ex.status === 401 || ex.status === 400 ? (ex.message || 'Současné heslo není správné.') : ex.message); }
    });
  }
})();
