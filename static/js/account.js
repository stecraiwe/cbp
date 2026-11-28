/* ActiveMatch – login, registration, settings (account + provider profile), legal pages */
(() => {
'use strict';
const AM = window.AM, { $, $$, esc, t, tn, ic } = AM, state = AM.state;
const MIN_PW = 8;

const afterLogin = () => { const r = AM.returnTo; AM.returnTo = null; if (r && r.startsWith('#/') && !/^#\/(login|register)/.test(r)) location.hash = r; else AM.go(AM.home()); };

/* ---- login ---- */
const demos = [['provider@activematch.demo', 'demoProvider'], ['provider2@activematch.demo', 'demoProvider2'], ['participant@activematch.demo', 'demoParticipant'], ['coordinator@activematch.demo', 'demoCoordinator']];
function loginHtml() {
  return `<div class="auth"><div class="auth-card"><h1>${t('login')}</h1><p class="lead">${t('loginIntro')}</p>
  <form id="login-form" novalidate>${AM.field(t('email'), 'email', '', 'email', true, 'autocomplete="username"')}
  <div class="mb-3"><label class="form-label" for="f-password">${t('password')}</label><input class="form-control" id="f-password" name="password" type="password" required autocomplete="current-password"></div>
  <button class="btn btn-primary w-100" type="submit">${t('login')}</button></form>
  <div class="auth-links"><span>${t('noAccount')} <a href="#/register">${t('register')}</a></span></div>
  <div class="demo-box" role="group" aria-labelledby="demo-title"><div class="demo-head"><span class="demo-tag">${t('demoBadge')}</span><strong id="demo-title">${t('demoAccounts')}</strong></div><p class="small muted mb-1">${t('demoLead')}</p><p class="small muted mb-2">${t('demoHint')}</p><div class="demo-list">${demos.map(([e, k]) => `<button type="button" class="demo-btn" data-demo="${e}"><span class="demo-tag" aria-hidden="true">${t('demoBadge')}</span><span>${t(k)}</span></button>`).join('')}</div></div></div></div>`;
}
function loginMount() {
  const f = $('#login-form');
  f.onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f));
    const u = state.users.find(x => x.email.toLowerCase() === String(d.email).trim().toLowerCase() && x.password === d.password);
    if (!u) return AM.notify(t('loginError'), 'error');
    state.current = u.id; AM.save(); afterLogin();
  };
  $$('[data-demo]').forEach(b => b.onclick = () => { f.email.value = b.dataset.demo; f.password.value = 'demo1234'; f.password.focus(); });
}
AM.views.login = { public: true, title: () => t('login'), html: loginHtml, mount: loginMount };

/* ---- register ---- */
function roleExtra(role) {
  return role === 'coordinator' ? `${AM.field(t('company'), 'company', '', 'text', true)}${AM.field(t('address'), 'address', '', 'text', true)}${AM.field(t('invoiceAddress'), 'invoiceAddress')}`
    : role === 'participant' ? `${AM.field(t('address'), 'address', '', 'text', true)}${AM.field(t('invoiceAddress'), 'invoiceAddress')}`
    : `${AM.field(t('address'), 'address', '', 'text', true)}${AM.area(t('description'), 'description', '', false, 3)}`;
}
function registerHtml() {
  return `<div class="auth"><div class="auth-card wide"><h1>${t('register')}</h1><p class="lead">${t('registerIntro')}</p>
  <form id="register-form" novalidate>
    ${AM.sel(t('role'), 'role', [['participant', `${t('participant')} ${t('participantHelp')}`], ['provider', `${t('provider')} ${t('providerHelp')}`], ['coordinator', `${t('coordinator')} ${t('coordinatorHelp')}`]], 'participant')}
    ${AM.field(t('name'), 'name', '', 'text', true, 'autocomplete="name"')}${AM.field(t('email'), 'email', '', 'email', true, 'autocomplete="email"')}
    ${AM.field(t('password'), 'password', '', 'password', true, `minlength="${MIN_PW}" autocomplete="new-password"`)}${AM.field(t('confirmPassword'), 'password2', '', 'password', true, 'autocomplete="new-password"')}
    <div id="role-extra">${roleExtra('participant')}</div>
    <label class="form-check mb-3"><input class="form-check-input" type="checkbox" name="terms" required><span class="form-check-label">${t('acceptTerms')} <a href="#/terms" target="_blank">${t('terms')}</a> · <a href="#/privacy" target="_blank">${t('privacy')}</a></span></label>
    <p class="demo-note" role="note">${t('demoRegisterNote')}</p><button class="btn btn-primary w-100" type="submit">${t('register')}</button></form>
  <div class="auth-links"><span>${t('haveAccount')} <a href="#/login">${t('login')}</a></span></div></div></div>`;
}
function registerMount() {
  const f = $('#register-form');
  f.role.onchange = () => { const keep = { name: f.name.value, email: f.email.value }; $('#role-extra').innerHTML = roleExtra(f.role.value); };
  f.onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f));
    if (!d.name.trim() || !d.email.trim()) return AM.notify(t('fillRequired'), 'error');
    if (d.password.length < MIN_PW) return AM.notify(t('passwordShort', { n: MIN_PW }), 'error');
    if (d.password !== d.password2) return AM.notify(t('passwordMismatch'), 'error');
    if (state.users.some(u => u.email.toLowerCase() === d.email.trim().toLowerCase())) return AM.notify(t('emailExists'), 'error');
    if (!(d.address || '').trim() || (d.role === 'coordinator' && !(d.company || '').trim())) return AM.notify(t('addressRequired'), 'error');
    if (!d.terms) return AM.notify(t('termsRequired'), 'error');
    const u = { id: AM.uid(), name: d.name.trim(), email: d.email.trim(), password: d.password, role: d.role, phone: '', address: d.address.trim(), invoiceAddress: (d.invoiceAddress || '').trim(), company: (d.company || '').trim() };
    if (d.role === 'provider') Object.assign(u, { description: (d.description || '').trim(), i18n: {}, baseLang: state.lang, phoneHours: '', activities: [], images: [], website: '', contactEmail: d.email.trim(), bookingsSeenAt: Date.now() });
    state.users.push(u); state.current = u.id; AM.save(); AM.notify(t('welcomeNew', { name: u.name }));
    if (u.role === 'provider') AM.go('settings'); else afterLogin();
  };
}
AM.views.register = { public: true, title: () => t('register'), html: registerHtml, mount: registerMount };

/* ---- settings ---- */
let profImages = [];
const imgHtml = () => `<div class="img-grid">${profImages.map((s, i) => `<figure class="img-tile ${i === 0 ? 'is-cover' : ''}"><img src="${esc(s)}" alt="">${i === 0 ? `<figcaption>${t('coverImage')}</figcaption>` : `<button type="button" class="btn btn-sm btn-light make-cover" data-i="${i}">${t('makeCover')}</button>`}<button type="button" class="img-remove" data-i="${i}" aria-label="${esc(t('removeImage'))}">${ic('x')}</button></figure>`).join('')}</div><p class="form-text">${profImages.length} / ${AM.MAX_IMAGES} ${t('images')}</p>`;

function storageInfo() {
  let used = 0; try { used = new Blob([JSON.stringify(state)]).size; } catch (_) { }
  const cap = 5 * 1024 * 1024, pct = Math.min(100, Math.round(used / cap * 100));
  return `<div class="small muted mb-1">${t('storageUsed', { kb: Math.round(used / 1024), pct })}</div><progress class="meter ${pct > 85 ? 'full' : pct > 60 ? 'low' : ''}" max="100" value="${pct}" aria-hidden="true"></progress>`;
}
function settingsHtml() {
  const u = AM.current(), prov = u.role === 'provider'; profImages = [...(u.images || [])];
  const account = prov ? `
    <h2 class="h5">${t('providerProfile')}</h2><p class="muted small">${t('providerProfileHelp')}</p>
    ${AM.field(t('providerName'), 'name', u.name, 'text', true)}
    <h3 class="h6">${t('translations')}</h3>${AM.i18nTabs(u, [{ name: 'description', label: t('description'), rows: 5 }])}
    ${AM.field(t('activityTypes'), 'activities', (u.activities || []).join(', '))}<div id="act-tr" class="mb-3">${AM.catTrFields(u.activities || [], 'in-form')}</div>
    ${AM.field(t('address'), 'address', u.address || '', 'text', true)}
    <div class="pair">${AM.field(t('phoneForBookings'), 'phone', u.phone || '', 'tel')}${AM.field(t('phoneHours'), 'phoneHours', u.phoneHours || '', 'text', false, `placeholder="${esc(t('phoneHoursHint'))}" maxlength="80"`)}</div><div class="form-text mb-3">${t('phoneForBookingsHelp')}</div>
    ${AM.field(t('publicEmail'), 'contactEmail', u.contactEmail || '', 'email')}
    ${AM.field(t('website'), 'website', u.website || '', 'url', false, 'placeholder="https://"')}
    <div class="mb-3"><div class="form-label">${t('profileImages')}</div><div id="img-area">${imgHtml()}</div><label class="btn btn-outline-secondary mb-0">${ic('upload')} ${t('uploadImages')}<input id="img-input" type="file" accept="image/*" multiple hidden></label></div>
    <h2 class="h5 mt-4">${t('accountSection')}</h2>
    ${AM.field(t('loginEmail'), 'email', u.email, 'email', true)}${AM.field(t('invoiceAddress'), 'invoiceAddress', u.invoiceAddress || '')}`
    : `<h2 class="h5">${t('accountSection')}</h2>
    ${AM.field(u.role === 'coordinator' ? t('contactPerson') : t('name'), 'name', u.name, 'text', true)}${u.role === 'coordinator' ? AM.field(t('company'), 'company', u.company || '', 'text', true) : ''}
    ${AM.field(t('email'), 'email', u.email, 'email', true)}${AM.field(t('phone'), 'phone', u.phone || '', 'tel')}
    ${AM.field(t('address'), 'address', u.address || '', 'text', true)}${AM.field(t('invoiceAddress'), 'invoiceAddress', u.invoiceAddress || '')}`;
  return `<div id="settings-page">${AM.pageHead(t('settingsTitle'), `${u.name} · ${t(u.role)}`, prov ? `<a class="btn btn-outline-secondary" href="#/provider/${esc(u.id)}">${ic('eye')} ${t('viewPublicProfile')}</a>` : '')}
  <div class="settings-grid">
    <form id="settings-form" class="panel" novalidate>${account}<button class="btn btn-primary" type="submit">${t('saveSettings')}</button></form>
    <div class="settings-side">
      <section class="panel mb-3"><h2 class="h5">${t('displayTitle')}</h2><p class="muted small">${t('displayIntro')}</p>${displayPanel()}</section>
      <form id="password-form" class="panel mb-3" novalidate><h2 class="h5">${t('changePassword')}</h2>
        ${AM.field(t('currentPassword'), 'current', '', 'password', true, 'autocomplete="current-password"')}${AM.field(t('newPassword'), 'password', '', 'password', true, `minlength="${MIN_PW}" autocomplete="new-password"`)}${AM.field(t('confirmPassword'), 'password2', '', 'password', true, 'autocomplete="new-password"')}
        <button class="btn btn-outline-secondary" type="submit">${t('changePassword')}</button></form>
      <section class="panel mb-3"><h2 class="h5">${t('dataPrivacy')}</h2><p class="muted small">${t('dataPrivacyText')}</p><div class="d-flex flex-wrap gap-2"><button type="button" class="btn btn-outline-secondary" data-act="export-me">${ic('download')} ${t('downloadMyData')}</button><button type="button" class="btn btn-outline-danger" data-act="delete-me">${ic('trash')} ${t('deleteAccount')}</button></div></section>
      <section class="panel"><h2 class="h5">${t('demoData')}</h2><p class="muted small">${t('demoDataText')}</p>${storageInfo()}<div class="d-flex flex-wrap gap-2 mt-3"><button type="button" class="btn btn-outline-secondary" data-act="backup">${ic('download')} ${t('fullBackup')}</button><label class="btn btn-outline-secondary mb-0">${ic('upload')} ${t('restoreBackup')}<input id="restorefile" type="file" accept="application/json,.json" hidden></label><button type="button" class="btn btn-outline-danger" data-act="reset-demo">${t('resetDemo')}</button></div></section>
    </div></div></div>`;
}
function settingsMount() {
  const f = $('#settings-form'), u = AM.current();
  f.onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f)), prov = u.role === 'provider';
    if (!d.name.trim() || !d.email.trim()) return AM.notify(t('fillRequired'), 'error');
    if (d.address !== undefined && !d.address.trim()) return AM.notify(t('addressRequired'), 'error');
    if (u.role === 'coordinator' && !d.company.trim()) return AM.notify(t('addressRequired'), 'error');
    if (state.users.some(x => x.id !== u.id && x.email.toLowerCase() === d.email.trim().toLowerCase())) return AM.notify(t('emailExists'), 'error');
    if (prov && d.website && !/^https?:\/\//i.test(d.website.trim())) return AM.notify(t('websiteInvalid'), 'error');
    Object.assign(u, { name: d.name.trim(), email: d.email.trim(), phone: (d.phone || '').trim(), address: d.address.trim(), invoiceAddress: (d.invoiceAddress || '').trim() });
    if (u.role === 'coordinator') u.company = d.company.trim();
    if (prov) {
      const tr = AM.readI18n(new FormData(f), ['description'], []);
      Object.assign(u, { description: tr.base.description, i18n: tr.i18n, baseLang: tr.baseLang, phoneHours: (d.phoneHours || '').trim(), activities: AM.splitList(d.activities), contactEmail: (d.contactEmail || '').trim(), website: (d.website || '').trim(), images: [...profImages] });
      AM.readCatTr($('#act-tr'));
      // keep denormalised booking titles untouched; provider name is looked up live
    }
    if (AM.save()) { AM.notify(t('saved')); AM.render(true); }
  };
  if (u.role === 'provider') {
    const actIn = $('#f-activities'), actBox = $('#act-tr');
    const refreshAct = () => { const over = AM.collectCatTr(actBox); actBox.innerHTML = AM.catTrFields(AM.splitList(actIn.value), 'in-form', over); };
    actIn.addEventListener('change', refreshAct); actIn.addEventListener('blur', refreshAct);
    $('#img-input').onchange = async e => {
      let skipped = 0;
      for (const file of [...e.target.files]) { if (profImages.length >= AM.MAX_IMAGES) { skipped++; continue; } try { profImages.push(await AM.readImage(file)); } catch (err) { AM.notify(err.message, 'error'); } }
      if (skipped) AM.notify(t('imageMax', { n: AM.MAX_IMAGES }), 'error');
      $('#img-area').innerHTML = imgHtml(); e.target.value = '';
    };
    $('#img-area').onclick = e => {
      const rm = e.target.closest('.img-remove'), mk = e.target.closest('.make-cover');
      if (rm) profImages.splice(+rm.dataset.i, 1); else if (mk) { const [x] = profImages.splice(+mk.dataset.i, 1); profImages.unshift(x); } else return;
      $('#img-area').innerHTML = imgHtml();
    };
  }
  $('#password-form').onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    if (d.current !== u.password) return AM.notify(t('currentPasswordWrong'), 'error');
    if (d.password.length < MIN_PW) return AM.notify(t('passwordShort', { n: MIN_PW }), 'error');
    if (d.password !== d.password2) return AM.notify(t('passwordMismatch'), 'error');
    u.password = d.password; AM.save(); e.target.reset(); AM.notify(t('passwordChanged'));
  };
  $('#restorefile').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const x = JSON.parse(await file.text());
      if (!x || x.version !== 4 || !Array.isArray(x.users) || !Array.isArray(x.courses) || !Array.isArray(x.bookings)) throw Error();
      if (!confirm(t('confirmRestore'))) return;
      x.favorites = x.favorites || []; x.reviews = x.reviews || []; AM.upgrade(x);
      AM.replaceState(x); AM.save(); AM.notify(t('restored')); AM.go('search');
    } catch (err) { AM.notify(t('importError'), 'error'); }
    e.target.value = '';
  };
}
AM.views.settings = { auth: true, title: () => t('settings'), html: settingsHtml, mount: settingsMount };
AM.views.profile = { auth: true, redirect: 'settings', html: () => '' };

document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return; const u = AM.current();
  if (a.dataset.act === 'export-me' && u) {
    const mineB = state.bookings.filter(b => b.user === u.id || b.owner === u.id);
    const data = { exportedAt: new Date().toISOString(), account: (({ password, ...r }) => r)(u), bookings: mineB, favorites: state.favorites.filter(f => f.user === u.id), reviews: state.reviews.filter(r => r.user === u.id), courses: u.role === 'provider' ? state.courses.filter(c => c.owner === u.id) : [] };
    AM.download('activematch-my-data.json', 'application/json', JSON.stringify(data, null, 2));
  }
  if (a.dataset.act === 'delete-me' && u) {
    if (!confirm(t('confirmDeleteAccount'))) return;
    const myCourses = state.courses.filter(c => c.owner === u.id).map(c => c.id);
    state.bookings = state.bookings.filter(b => b.user !== u.id && b.owner !== u.id);
    state.courses = state.courses.filter(c => c.owner !== u.id);
    state.reviews = state.reviews.filter(r => r.user !== u.id && !myCourses.includes(r.courseId));
    state.favorites = state.favorites.filter(f => f.user !== u.id && !(f.type === 'provider' && f.id === u.id) && !(f.type === 'course' && myCourses.includes(f.id)));
    state.users = state.users.filter(x => x.id !== u.id); state.current = null; AM.save(); AM.notify(t('accountDeleted')); AM.go('search');
  }
  if (a.dataset.act === 'backup') AM.download('activematch-backup.json', 'application/json', JSON.stringify(state, null, 2));
  if (a.dataset.act === 'reset-demo') { if (confirm(t('confirmReset'))) { AM.resetAll(); AM.notify(t('resetDone')); AM.go('search'); } }
});


/* ---- display preferences (text size, contrast, spacing) ---- */
function displayPanel() {
  const p = AM.prefs(), size = (v, l) => `<button type="button" class="btn btn-outline-secondary size-opt size-${v} ${p.size === v ? 'active' : ''}" data-size="${v}" aria-pressed="${p.size === v}">${t(l)}</button>`;
  const sw = (k, label, help) => `<label class="switch-row"><input class="form-check-input" type="checkbox" data-pref="${k}" ${p[k] ? 'checked' : ''}><span><strong>${t(label)}</strong><small>${t(help)}</small></span></label>`;
  return `<div id="display-panel"><div class="mb-3"><div class="form-label" id="sz-l">${t('textSize')}</div><div class="size-row" role="group" aria-labelledby="sz-l">${size('normal', 'sizeNormal')}${size('large', 'sizeLarge')}${size('xl', 'sizeXL')}</div></div>
    ${sw('contrast', 'highContrast', 'highContrastHelp')}${sw('space', 'roomySpacing', 'roomySpacingHelp')}
    <div class="preview"><div class="small muted">${t('displayPreview')}</div><p class="mb-0">${t('displaySample')}</p></div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-size]'); if (!b) return;
  AM.setPrefs({ size: b.dataset.size }); AM.render(true);
});
document.addEventListener('change', e => {
  const c = e.target.closest('input[data-pref]'); if (!c) return;
  AM.setPrefs({ [c.dataset.pref]: c.checked }); AM.render(true);
});
AM.views.display = { public: true, title: () => t('displayTitle'), html: () => AM.pageHead(t('displayTitle'), t('displayIntro')) + `<div class="panel mw-52">${displayPanel()}</div>` };

/* ---- payment & fees ---- */
const costBlock = (h, b) => `<section class="panel cost-block"><h2 class="h5">${t(h)}</h2><p class="mb-0">${t(b)}</p></section>`;
AM.views.costs = { public: true, title: () => t('costsTitle'), html: () => `<div class="mw-52">${AM.pageHead(t('costsTitle'), t('costsIntro'))}<div class="alert alert-info" role="note">${t('costsProto')}</div>${costBlock('costsH1', 'costsB1')}${costBlock('costsH5', 'costsB5')}${costBlock('costsH2', 'costsB2')}${costBlock('costsH3', 'costsB3')}${costBlock('costsH4', 'costsB4')}</div>` };

/* ---- legal pages ---- */
const legal = k => ({ title: () => t(k), public: true, html: () => AM.pageHead(t(k)) + `<div class="panel mw-52 legal-text"><p>${t('legalIntro')}</p><p class="pre-line">${t(k === 'terms' ? 'termsText' : k === 'privacy' ? 'privacyText' : 'imprintText')}</p><p class="legal-warning">${t('legalNote')}</p></div>` });
AM.views.terms = legal('terms'); AM.views.privacy = legal('privacy'); AM.views.imprint = legal('imprint');
})();
