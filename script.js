/* Private Capital Circle — interakce webu.
 * Žádost o přístup se posílá jako lead do CRM přes crm.js (tam je i klíč webu). */
(() => {
  'use strict';

  const FORM_NAME = 'Private Capital Circle – Žádost o privátní přístup';

  /* Přihlášení je zatím jen ukázkové (statický web nemá server pro účty):
   * přijme jakékoli vyplněné údaje. Skutečné účty členů se napojí později. */

  const layer = document.getElementById('dialog-layer');
  const panel = document.getElementById('dialog-panel');
  const content = document.getElementById('dialog-content');
  const closeButton = document.getElementById('dialog-close');
  const menuToggle = document.getElementById('menu-toggle');
  const menu = document.getElementById('main-nav');
  const heroShell = document.querySelector('.hero-shell');
  const INLINE = ['membership', 'login'];
  let previousFocus = null;

  // Člen: odemkne se menu a sekce #klub, úvod (fotka, texty, pás výhod) se skryje.
  const members = document.getElementById('klub');
  function setLoggedIn(on, quiet) {
    document.body.classList.toggle('access-locked', !on);
    document.body.classList.toggle('is-member', on);
    members.hidden = !on;
    if (!quiet) window.scrollTo({ top: 0, behavior: 'smooth' });
    if (on && window.__ikRevealCheck) setTimeout(window.__ikRevealCheck, 50);
  }

  const icon = {
    person: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5h3.5l1.8 4.5-2.3 1.5a11 11 0 0 0 6.5 6.5l1.5-2.3 4.5 1.8V19a1.5 1.5 0 0 1-1.5 1.5C10.8 20.5 3.5 13.2 3.5 5A1.5 1.5 0 0 1 5 3.5z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6l8.5 7 8.5-7"/></svg>',
    coins: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6M5 10v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-4M5 14v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    arrow: '<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M13 5l7 7-7 7"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };
  const field = (id, name, type, ph, ico, extra = '') =>
    `<div class="field field-ico">${icon[ico]}<input id="${id}" name="${name}" type="${type}" placeholder="${ph}" aria-label="${ph}" required ${extra}><small data-error-for="${id}" aria-live="polite"></small></div>`;

  // Telefon: předvolba CZ/SK + přesně 9 číslic; e-mail: jméno@doména.koncovka
  const PREFIX = '<select class="prefix" name="prefix" aria-label="Předvolba"><option value="+420">CZ +420</option><option value="+421">SK +421</option></select>';
  const phoneField = (id) =>
    `<div class="field field-ico field-phone">${icon.phone}${PREFIX}<input id="${id}" name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="123 456 789" aria-label="Telefonní číslo (9 číslic)" maxlength="11" required><small data-error-for="${id}" aria-live="polite"></small></div>`;
  const phoneDigits = (el) => {
    let d = el.value.replace(/\D/g, '');
    const pre = (el.form && el.form.elements.prefix ? el.form.elements.prefix.value : '+420').slice(1);
    if (d.length === 12 && (d.startsWith('420') || d.startsWith('421'))) d = d.slice(3);
    if (d.length === 14 && d.startsWith('00')) d = d.slice(5);
    return { d, pre };
  };
  const fmt9 = (d) => d.replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3');
  const EMAIL_RE = /^(?!\.)(?!.*\.\.)[A-Za-z0-9._%+-]+(?<!\.)@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
  function emailMsg(v) {
    if (!v.includes('@')) return 'E-mail musí obsahovat zavináč (@).';
    const [local, domain = ''] = v.split('@');
    if (v.split('@').length > 2) return 'E-mail může obsahovat jen jeden zavináč.';
    if (!local) return 'Doplňte část e-mailu před zavináčem.';
    if (!domain.includes('.')) return 'Doplňte doménu s koncovkou, např. jmeno@email.cz.';
    if (!/\.[A-Za-z]{2,}$/.test(domain)) return 'Doplňte koncovku domény, např. .cz nebo .com.';
    return EMAIL_RE.test(v) ? '' : 'Zadejte e-mail ve tvaru jmeno@email.cz (bez mezer a dvojitých teček).';
  }

  const dialogs = {
    about: `
      <h2 id="dialog-title">O Private Capital Circle</h2>
      <p>Privátní investiční klub od 5 mil. Kč. Projekty představujeme individuálně, s ohledem na investiční cíle a preference každého člena.</p>
      <ul class="facts"><li>Privátní investiční přístup</li><li>Individuální představení projektů</li><li>Diskrétnost a profesionalita</li></ul>`,
    projects: `
      <h2 id="dialog-title">Vybrané projekty</h2>
      <p>Projekty Vám představíme osobně v návaznosti na vaše preference uvedené v investičním profilu.</p>
      <p>Automatickou provázanost připravujeme v nejbližší době – poté se Vám zde automaticky budou zobrazovat nové příležitosti spolu s notifikací na Váš e-mail.</p>
      <p>Na řešení intenzivně pracujeme – děkujeme za pochopení.</p>
      <button type="button" class="cta dialog-submit dialog-action" data-scroll="top"><span>Zpět</span>${icon.arrow}</button>`,
    contact: () => {
      // Pracovní dny (po–pá) na 3 týdny dopředu, časy po půlhodinách 9:00–19:00
      const days = [];
      const d = new Date(); d.setHours(12, 0, 0, 0);
      while (days.length < 15) {
        d.setDate(d.getDate() + 1);
        const wd = d.getDay();
        if (wd === 0 || wd === 6) continue;
        const label = d.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' });
        days.push(`<option value="${label}">${label.charAt(0).toUpperCase() + label.slice(1)}</option>`);
      }
      const times = [];
      for (let m = 9 * 60; m <= 19 * 60; m += 30) times.push(`${Math.floor(m / 60)}:${m % 60 ? '30' : '00'}`);
      return `
      <h2 id="dialog-title">Kontakt</h2>
      <p class="dialog-intro">Napište nám zprávu a zvolte, kdy se vám máme ozvat.</p>
      <form id="contact-form" class="form-grid" novalidate>
        <div class="field"><label for="contact-name">Jméno a příjmení *</label><input id="contact-name" name="name" type="text" autocomplete="name" maxlength="120" required><small data-error-for="contact-name" aria-live="polite"></small></div>
        <div class="field-row">
          <div class="field"><label for="contact-phone">Telefon *</label><div class="phone-row">${PREFIX}<input id="contact-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="123 456 789" maxlength="11" required></div><small data-error-for="contact-phone" aria-live="polite"></small></div>
          <div class="field"><label for="contact-email">E-mail *</label><input id="contact-email" name="email" type="email" autocomplete="email" maxlength="254" required><small data-error-for="contact-email" aria-live="polite"></small></div>
        </div>
        <div class="field"><label for="contact-message">Zpráva *</label><textarea id="contact-message" name="message" maxlength="2000" required></textarea><small data-error-for="contact-message" aria-live="polite"></small></div>
        <fieldset class="field-pref">
          <legend>Preferovaný čas spojení</legend>
          <div class="field-row">
            <div class="field"><label for="contact-day">Den (po–pá)</label><select id="contact-day" name="day"><option value="">Kdykoli</option>${days.join('')}</select></div>
            <div class="field"><label for="contact-time">Čas</label><select id="contact-time" name="time"><option value="">Kdykoli</option>${times.map((t) => `<option value="${t}">${t}</option>`).join('')}</select></div>
          </div>
        </fieldset>
        <input class="hp" type="text" name="company_website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button type="submit" class="cta dialog-submit"><span>Odeslat zprávu</span>${icon.arrow}</button>
        <p class="login-status" id="contact-status" role="status" aria-live="polite"></p>
      </form>`;
    },
    membership: `
      <h2 id="dialog-title">Žádost o přístup</h2>
      <form id="membership-form" class="form-grid" novalidate>
        ${field('member-name', 'name', 'text', 'Jméno a příjmení', 'person', 'autocomplete="name" maxlength="100"')}
        ${phoneField('member-phone')}
        ${field('member-email', 'email', 'email', 'E-mail', 'mail', 'autocomplete="email" maxlength="200"')}
        <div class="field field-ico">${icon.coins}<select id="member-volume" name="volume" required aria-label="Orientační výše plánované investice"><option value="">Orientační výše plánované investice</option><option>5–10 mil. Kč</option><option>10–25 mil. Kč</option><option>25–50 mil. Kč</option><option>Více než 50 mil. Kč</option></select>${icon.chev}<small data-error-for="member-volume" aria-live="polite"></small></div>
        <label class="consent"><input type="checkbox" id="member-consent" name="consent" required><span>Souhlasím se zpracováním osobních údajů za účelem vyřízení žádosti.</span></label>
        <small class="consent-error" data-error-for="member-consent" aria-live="polite"></small>
        <button type="submit" class="cta dialog-submit"><span>Odeslat žádost</span>${icon.arrow}</button>
        <p class="fine-print">Spojíme se s Vámi telefonicky nejpozději do dvou pracovních dnů od odeslání Vaší žádosti. Děkujeme za Váš zájem o členství v našem klubu.</p>
      </form>`,
    login: `
      <h2 id="dialog-title">Přihlášení členů</h2>
      <form id="login-form" class="form-grid" novalidate>
        ${field('login-email', 'email', 'email', 'E-mail', 'mail', 'autocomplete="username" maxlength="200"')}
        ${field('login-password', 'password', 'password', 'Heslo', 'lock', 'autocomplete="current-password" maxlength="200"')}
        <p class="form-error" id="login-error" role="alert" hidden>Vyplňte e-mail a heslo.</p>
        <button type="submit" class="cta dialog-submit"><span>Přihlásit se</span>${icon.arrow}</button>
        <p class="fine-print"><a class="link-btn" href="zapomenute-heslo.html">Zapomenuté heslo?</a></p>
        <p class="fine-print">Přístup do členské sekce získáte po schválení vaší žádosti. <button type="button" class="link-btn" data-open="membership">Požádat o přístup</button></p>
      </form>`
  };

  function closeMenu() {
    menu.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Otevřít navigaci');
  }
  function openDialog(type) {
    if (!Object.hasOwn(dialogs, type)) return;
    if (layer.hidden) previousFocus = document.activeElement;
    closeMenu();
    content.innerHTML = typeof dialogs[type] === 'function' ? dialogs[type]() : dialogs[type];
    panel.dataset.kind = type;
    // Žádost a login se zobrazí jako karta přímo na fotce (v místě křesla), bez zamlžení pozadí.
    const inline = INLINE.includes(type) && window.innerWidth > 820;
    layer.classList.toggle('is-inline', inline);
    (inline ? heroShell : document.body).appendChild(layer);
    if (inline && window.scrollY > 40) window.scrollTo({ top: 0, behavior: 'smooth' });
    layer.hidden = false;
    if (!inline) document.body.classList.add('modal-open');
    const first = content.querySelector('input,select');
    (first || panel).focus();
  }
  function closeDialog() {
    if (layer.hidden) return;
    layer.hidden = true;
    layer.classList.remove('is-inline');
    document.body.classList.remove('modal-open');
    content.replaceChildren();
    if (previousFocus && document.contains(previousFocus)) previousFocus.focus();
    previousFocus = null;
  }

  function validate(form) {
    let firstBad = null;
    form.querySelectorAll('[required]').forEach((el) => {
      const v = el.type === 'checkbox' ? '' : el.value.trim();
      let msg = '';
      if (el.type === 'checkbox') { if (!el.checked) msg = 'Pro odeslání je potřeba souhlas.'; }
      else if (!v) msg = el.tagName === 'SELECT' ? 'Vyberte prosím možnost.' : 'Vyplňte prosím toto pole.';
      else if (el.type === 'email' && form.id !== 'login-form') msg = emailMsg(v);
      else if (el.type === 'tel') { const { d } = phoneDigits(el); msg = d.length === 9 ? '' : `Telefonní číslo musí mít 9 číslic (zadáno ${d.length}).`; if (!msg) el.value = fmt9(d); }
      else if (el.name === 'name' && v.split(/\s+/).length < 2) msg = 'Zadejte jméno i příjmení.';
      else if (el.tagName === 'TEXTAREA' && v.length < 3) msg = 'Napište nám prosím zprávu.';
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      const err = form.querySelector(`[data-error-for="${el.id}"]`);
      if (err) err.textContent = msg;
      if (msg && !firstBad) firstBad = el;
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  const sendLead = (data) => window.IK_CRM.sendLead(data);

  async function submitMembership(form) {
    const btn = form.querySelector('.dialog-submit');
    const v = (n) => form.elements[n].value.trim();
    btn.disabled = true;
    btn.textContent = 'Odesílám…';
    try {
      const res = await sendLead({
        name: v('name'),
        email: v('email'),
        phone: `${form.elements.prefix.value} ${fmt9(phoneDigits(form.elements.phone).d)}`,
        consent: true,
        formular: FORM_NAME,
        message: `Orientační výše plánované investice: ${v('volume')}`
      });
      content.innerHTML = `<div class="success-icon">${icon.check}</div>
        <h2 id="dialog-title">Děkujeme za Vaši žádost.</h2>
        <p>Nejpozději do dvou pracovních dnů se s Vámi telefonicky spojíme, společně ji projdeme a následně rozhodneme o schválení Vašeho vstupu do Private Capital Circle.</p>
        ${res && res.demo ? '<p class="fine-print">Ukázkový režim: CRM zatím není připojené, údaje nebyly odeslány.</p>' : ''}
        <button type="button" class="cta dialog-submit" id="close-success">Zavřít</button>`;
      content.querySelector('#close-success').addEventListener('click', closeDialog);
      panel.focus();
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = `<span>Odeslat žádost</span>${icon.arrow}`;
      let e = form.querySelector('.form-error');
      if (!e) { e = document.createElement('p'); e.className = 'form-error'; e.setAttribute('role', 'alert'); btn.before(e); }
      e.textContent = 'Žádost se nepodařilo odeslat. Zkuste to prosím znovu za chvíli.';
    }
  }

  // Přihlášení přes CRM (club.js); v ukázkovém režimu stačí vyplnit cokoli.
  async function submitLogin(form) {
    const email = form.elements.email, pass = form.elements.password;
    const err = form.querySelector('#login-error');
    const btn = form.querySelector('.dialog-submit');
    if (!email.value.trim() || !pass.value) { err.textContent = 'Vyplňte e-mail a heslo.'; err.hidden = false; (email.value.trim() ? pass : email).focus(); return; }
    err.hidden = true; btn.disabled = true;
    try {
      await window.PCC_CLUB.login(email.value.trim(), pass.value);
      closeDialog();
      setLoggedIn(true);
    } catch (e) {
      err.textContent = e.message || 'Nesprávný e-mail nebo heslo.'; err.hidden = false; pass.value = ''; pass.focus();
    } finally { btn.disabled = false; }
  }

  async function submitContact(form) {
    const v = (n) => (form.elements[n] ? form.elements[n].value.trim() : '');
    const st = form.querySelector('#contact-status');
    const btn = form.querySelector('.dialog-submit');
    const day = v('day'), time = v('time');
    const pref = day || time ? `${day || 'kterýkoli pracovní den'}${time ? ', ' + time : ''}` : 'kdykoli (po–pá 9:00–19:00)';
    btn.disabled = true; st.textContent = 'Odesílám…';
    try {
      const res = await sendLead({
        name: v('name'), phone: `${form.elements.prefix.value} ${fmt9(phoneDigits(form.elements.phone).d)}`, email: v('email'),
        formular: 'Kontakt',
        message: v('message') + '\n\nPreferovaný čas spojení: ' + pref
      });
      content.innerHTML = `<div class="success-icon">${icon.check}</div>
        <h2 id="dialog-title">Děkujeme za zprávu</h2>
        <p>Ozveme se vám ${day || time ? 'v termínu: <strong>' + pref + '</strong>' : 'co nejdříve'}.</p>
        ${res && res.demo ? '<p class="fine-print">Ukázkový režim: CRM zatím není připojené, zpráva nebyla odeslána.</p>' : ''}
        <button type="button" class="cta dialog-submit" data-dismiss="true">Zavřít</button>`;
      panel.focus();
    } catch (err) {
      btn.disabled = false; st.textContent = 'Zprávu se nepodařilo odeslat. Zkuste to prosím znovu za chvíli.';
    }
  }

  document.addEventListener('click', (event) => {
    const scrollBtn = event.target.closest('[data-scroll]');
    if (scrollBtn) { event.preventDefault(); closeMenu(); closeDialog(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const trigger = event.target.closest('[data-open]');
    if (trigger) { event.preventDefault(); openDialog(trigger.dataset.open); return; }
    if (event.target.closest('[data-dismiss]')) { closeDialog(); return; }
    if (!layer.hidden && layer.classList.contains('is-inline') && !event.composedPath().includes(panel)) closeDialog();
  });
  document.querySelectorAll('.js-logout').forEach((b) => b.addEventListener('click', async () => { closeMenu(); await window.PCC_CLUB.logout(); setLoggedIn(false); }));

  content.addEventListener('submit', (event) => {
    const form = event.target;
    event.preventDefault();
    if (form.id === 'login-form') { submitLogin(form); return; }
    if (!validate(form)) return;
    if (form.id === 'membership-form') submitMembership(form);
    if (form.id === 'contact-form') submitContact(form);
  });
  content.addEventListener('input', (event) => {
    const el = event.target;
    if (!el.matches('input,select,textarea')) return;
    el.setAttribute('aria-invalid', 'false');
    const fb = content.querySelector(`[data-error-for="${el.id}"]`);
    if (fb) fb.textContent = '';
    const le = content.querySelector('#login-error');
    if (le) le.hidden = true;
  });
  content.addEventListener('input', (event) => {
    const el = event.target;
    if (el.type !== 'tel') return;
    const { d } = phoneDigits(el);
    el.value = d.slice(0, 9).replace(/(\d{3})(?=\d)/g, '$1 ');
  });
  content.addEventListener('blur', (event) => {
    const el = event.target;
    if (!el.matches || !el.matches('input[type=email], input[type=tel]') || !el.value.trim()) return;
    const form = el.form; if (!form || form.id === 'login-form') return;
    const v = el.value.trim();
    const msg = el.type === 'email' ? emailMsg(v) : (phoneDigits(el).d.length === 9 ? '' : `Telefonní číslo musí mít 9 číslic (zadáno ${phoneDigits(el).d.length}).`);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    const err = form.querySelector(`[data-error-for="${el.id}"]`); if (err) err.textContent = msg;
  }, true);
  content.addEventListener('change', (event) => {
    if (event.target.matches('select')) event.target.classList.toggle('has-value', !!event.target.value);
  });

  closeButton.addEventListener('click', closeDialog);
  menuToggle.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') !== 'true';
    menu.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Zavřít navigaci' : 'Otevřít navigaci');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { if (!layer.hidden) closeDialog(); else closeMenu(); return; }
    if (event.key !== 'Tab' || layer.hidden) return;
    const controls = Array.from(panel.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href]'));
    if (!controls.length) return;
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 820) closeMenu(); });

  // Stav přihlášení se zjišťuje z CRM (GET /me), v ukázkovém režimu z prohlížeče.
  window.PCC_CLUB.me().then((m) => { if (m) setLoggedIn(true, true); }).catch(() => {});
  // Odkazy z ostatních stránek (patička, právní stránky): index.html#kontakt, #projekty, #zadost, #login
  if (location.hash === '#kontakt') location.replace('kontakt.html');
  const HASH = { '#projekty': 'projects', '#zadost': 'membership', '#login': 'login' };
  if (HASH[location.hash]) setTimeout(() => openDialog(HASH[location.hash]), 300);

  // Úvod: fotky na pozadí se střídají – rozostřené prolnutí, zlatý odlesk a pomalý pohyb kamery; začíná jachta
  (() => {
    const slides = Array.from(document.querySelectorAll('.hero-slides .slide'));
    const sheen = document.querySelector('.hero-sheen');
    if (slides.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let i = 0;
    addEventListener('load', () => slides.slice(1).forEach((s) => { const img = new Image(); img.src = s.style.backgroundImage.slice(5, -2); }));
    const restart = (el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; };
    setInterval(() => {
      if (document.hidden || document.body.classList.contains('is-member')) return;
      const prev = slides[i];
      prev.classList.remove('is-active');
      prev.classList.add('was-active');
      setTimeout(() => prev.classList.remove('was-active'), 3400);
      i = (i + 1) % slides.length;
      restart(slides[i]);
      slides[i].classList.add('is-active');
      if (sheen) { sheen.classList.remove('run'); void sheen.offsetWidth; sheen.classList.add('run'); }
    }, 8000);
  })();

  // Animace: bloky klubu se objeví při scrollování (s pojistkou při scrollu / po přihlášení)
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const items = document.querySelectorAll('.m-closing, .m-intro, .m-pillar, .m-step');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    items.forEach((el, i) => {
      el.classList.add('reveal');
      if (el.classList.contains('m-pillar')) el.style.transitionDelay = (i % 3) * 0.12 + 's';
      io.observe(el);
    });
    const check = () => items.forEach((el) => {
      if (el.classList.contains('is-visible')) return;
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight - 40 && r.height) el.classList.add('is-visible');
    });
    addEventListener('scroll', check, { passive: true });
    addEventListener('resize', check);
    setTimeout(check, 300);
    window.__ikRevealCheck = check;
  }
})();
