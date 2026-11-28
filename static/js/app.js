/* ActiveMatch – application shell (navigation, theme, language) and hash router */
(() => {
'use strict';
const AM = window.AM, { $, $$, esc, t, ic } = AM, state = AM.state;

/* ---- theme ---- */
const prefersDark = () => window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
const theme = () => state.theme || (prefersDark() ? 'dark' : 'light');
const applyTheme = () => { document.documentElement.dataset.bsTheme = theme(); const m = $('meta[name=theme-color]'); if (m) m.content = theme() === 'dark' ? '#1f1814' : '#fffaf5'; };

/* ---- route helpers ---- */
const parseHash = () => {
  const raw = decodeURIComponent((location.hash || '').replace(/^#\/?/, '')).split('?')[0];
  const [name, ...rest] = raw.split('/');
  return { name: name || AM.home(), id: rest[0] || '' };
};
/* display preferences (text size, contrast, spacing) live outside the app data so resets and restores keep them */
const PREF_KEY = 'activematch.display';
AM.prefs = () => { try { return { size: 'normal', contrast: false, space: false, ...(JSON.parse(localStorage.getItem(PREF_KEY)) || {}) }; } catch (_) { return { size: 'normal', contrast: false, space: false }; } };
AM.setPrefs = patch => { try { localStorage.setItem(PREF_KEY, JSON.stringify({ ...AM.prefs(), ...patch })); } catch (_) { } AM.applyPrefs(); };
AM.applyPrefs = () => { const p = AM.prefs(), r = document.documentElement; r.dataset.size = p.size; r.dataset.contrast = p.contrast ? 'high' : 'normal'; r.dataset.space = p.space ? 'roomy' : 'normal'; };
AM.HELPLINE = '+41 44 000 00 00';
AM.applyPrefs();
const GROUP = { home: 'home', credits: '', favourites: 'favourites', pay: 'bookings', costs: '', display: '', search: 'search', course: 'search', provider: 'search', bookings: 'bookings', booking: 'bookings', manage: 'manage', 'new-course': 'manage', edit: 'manage', attendees: 'manage', settings: 'settings', profile: 'settings' };
const newBookings = () => { const u = AM.current(); if (!u || u.role !== 'provider') return 0; return state.bookings.filter(b => b.owner === u.id && b.status === 'confirmed' && b.created > (u.bookingsSeenAt || 0)).length; };

/* ---- shell ---- */
function renderShell() {
  const u = AM.current(), active = GROUP[parseHash().name] || '', dark = theme() === 'dark', n = newBookings();
  const prov = !!u && u.role === 'provider', fc = AM.favCount();
  /* role-specific menu: providers get their management tools, everyone else gets discovery */
  const links = prov ? [['manage', t('manage'), 'grid'], ['bookings', t('bookings'), 'calendar']]
    : [['home', t('home'), 'home'], ['search', t('search'), 'search'], ...(u ? [['favourites', t('favNav'), 'heart'], ['bookings', t('bookings'), 'calendar']] : [])];
  const badge = (p) => p === 'bookings' && n ? `<span class="count">${n}</span>` : p === 'favourites' && fc ? `<span class="count fav-count">${fc}</span>` : '';
  const brand = $('.brand'); if (brand) brand.setAttribute('href', '#/' + AM.home());

  $('#nav').innerHTML = links.map(([p, l]) => `<li><a href="#/${p}" class="${active === p ? 'active' : ''}" ${active === p ? 'aria-current="page"' : ''}>${esc(l)}${badge(p)}</a></li>`).join('');

  const themeLabel = dark ? t('lightMode') : t('darkMode');
  const sizeBtn = `<a class="iconbtn size-btn ${active === '' && parseHash().name === 'display' ? 'show' : ''}" href="#/display" aria-label="${esc(t('displayTitle'))}" title="${esc(t('displayTitle'))}"><span aria-hidden="true">A<small>A</small></span></a>`;
  const themeBtn = `<button type="button" class="iconbtn" data-act="theme" aria-label="${esc(themeLabel)}" title="${esc(themeLabel)}">${ic(dark ? 'sun' : 'moon')}</button>`;
  $('#actions').innerHTML = `<select id="lang" class="form-select form-select-sm lang-select" aria-label="${esc(t('language'))}">${AM.LANGS.map(l => `<option value="${l.code}" ${state.lang === l.code ? 'selected' : ''}>${l.short}</option>`).join('')}</select>${sizeBtn}${themeBtn}<span class="vsep" aria-hidden="true"></span>`
    + (u ? `<a class="iconbtn ${active === 'settings' ? 'show' : ''}" href="#/settings" aria-label="${esc(t('settings') + ' – ' + u.name)}" title="${esc(t('settings') + ' – ' + u.name)}">${ic('gear')}</a><button type="button" class="btn btn-sm btn-outline-secondary" data-act="logout">${ic('logout')} ${t('logout')}</button>`
      : `<a class="btn btn-sm btn-outline-secondary" href="#/login">${t('login')}</a><a class="btn btn-sm btn-primary" href="#/register">${t('register')}</a>`);

  const item = (href, icon, label, cls = '', extra = '') => `<li><a href="${href}" class="${cls}" ${extra}>${ic(icon)}<span>${esc(label)}</span>${extra.includes('data-badge') ? '' : ''}</a></li>`;
  $('#mobile-body').innerHTML = `
    ${u ? `<div class="sidebar-user"><span class="avatar">${esc(AM.initials(u.name))}</span><div class="min-w-0"><div class="fw-bold text-truncate">${esc(u.name)}</div><div class="small muted">${esc(t(u.role))}</div></div></div>` : ''}
    <ul class="sidenav">${links.map(([p, l, i]) => `<li><a href="#/${p}" class="${active === p ? 'active' : ''}">${ic(i)}<span>${esc(l)}</span>${badge(p)}</a></li>`).join('')}${u ? `<li><a href="#/settings" class="${active === 'settings' ? 'active' : ''}">${ic('gear')}<span>${t('settings')}</span></a></li>` : ''}</ul>
    <div class="sidebar-prefs">
      <div class="pref-row"><span>${t('language')}</span><div class="seg" role="group" aria-label="${esc(t('language'))}">${AM.LANGS.map(l => `<button type="button" class="btn btn-sm btn-outline-secondary ${state.lang === l.code ? 'active' : ''}" data-lang="${l.code}" aria-pressed="${state.lang === l.code}">${l.label}</button>`).join('')}</div></div>
      <div class="pref-row"><span>${t('textSize')}</span><a class="btn btn-sm btn-outline-secondary" href="#/display"><span aria-hidden="true">A<small>A</small></span> ${t('displayTitle')}</a></div>
      <div class="pref-row"><span>${t('appearance')}</span><button type="button" class="btn btn-sm btn-outline-secondary" data-act="theme">${ic(dark ? 'sun' : 'moon')} ${esc(themeLabel)}</button></div>
    </div>
    <ul class="sidenav">${u ? `<li><button type="button" data-act="logout">${ic('logout')}<span>${t('logout')}</span></button></li>` : `<li><a href="#/login">${ic('login')}<span>${t('login')}</span></a></li><li><a href="#/register">${ic('user')}<span>${t('register')}</span></a></li>`}</ul>
    <div class="sidebar-legal"><a href="#/costs">${t('costsTitle')}</a><a href="#/terms">${t('terms')}</a><a href="#/privacy">${t('privacy')}</a><a href="#/imprint">${t('imprint')}</a><a href="#/credits">${t('credits')}</a></div>`;

  $('#menu-btn').setAttribute('aria-label', t('menu'));
  $('#sidebar-title').textContent = 'ActiveMatch';
  $('#sidebar-close').setAttribute('aria-label', t('close'));
  $('#footer-body').innerHTML = `<div class="foot-brand"><strong>ActiveMatch</strong><span>${t('footerTagline')}</span></div>
    <div class="foot-help"><strong>${ic('phone')} ${t('helpline')}</strong><a href="tel:${AM.HELPLINE.replace(/[^\d+]/g, '')}">${AM.HELPLINE}</a><span>${t('helplineHours')}</span></div>
    <nav class="foot-links" aria-label="Info"><a href="#/costs">${t('costsTitle')}</a><a href="#/display">${t('displayTitle')}</a><a href="#/terms">${t('terms')}</a><a href="#/privacy">${t('privacy')}</a><a href="#/imprint">${t('imprint')}</a><a href="#/credits">${t('credits')}</a></nav>`;
  const pb = $('#proto'); if (pb) pb.textContent = t('protoBanner');
  $('#skip').textContent = t('skipToContent');
}
AM.refreshNav = renderShell;

/* ---- router ---- */
function notFound() { return AM.pageHead('404') + AM.empty(t('notFound'), 'search', `<a class="btn btn-primary btn-sm" href="#/search">${t('backToSearch')}</a>`); }
let lastRoute = '';
AM.render = function (keepScroll) {
  AM.onFavs = null;
  let { name, id } = parseHash();
  const u = AM.current();
  if (name === 'courses') { location.replace('#/search'); return; }
  if (AM.isProvider() && (name === 'search' || name === 'home' || (name === 'provider' && id !== u.id))) { location.replace('#/manage'); return; }
  if (name === 'logout') { state.current = null; AM.save(); location.replace('#/search'); return; }
  const v = AM.views[name];
  if (v && v.redirect) { location.replace('#/' + v.redirect); return; }
  if (v && v.auth && !u) { AM.returnTo = location.hash; AM.notify(t('loginRequired')); location.replace('#/login'); return; }
  if (v && v.role && u && u.role !== v.role) { location.replace('#/search'); return; }
  if (v && v.role && !u) { AM.returnTo = location.hash; location.replace('#/login'); return; }
  if (v && v.owns) { const c = AM.courseById(id); if (c && c.owner !== u.id) { location.replace('#/manage'); return; } }
  if ((name === 'login' || name === 'register') && u) { location.replace('#/' + AM.home()); return; }
  if (!['login', 'register', 'course'].includes(name)) AM.returnTo = null;
  const main = $('#main');
  try {
    main.innerHTML = v ? v.html({ id }) : notFound();
    document.title = `${v ? (v.title ? v.title({ id }) : '') : '404'} · ActiveMatch`;
    if (v && v.mount) v.mount({ id });
  } catch (err) {
    console.error(err);
    main.innerHTML = AM.pageHead(t('errorTitle')) + AM.empty(t('errorText'), 'x', `<a class="btn btn-primary btn-sm" href="#/search">${t('backToSearch')}</a>`);
  }
  renderShell();
  const route = name + '/' + id;
  if (!keepScroll && route !== lastRoute) { window.scrollTo(0, 0); }
  lastRoute = route;
};

/* ---- language switch: re-render, but keep whatever has been typed into a form on the page ---- */
function snapshotForm() {
  const main = $('#main'), out = [];
  if (!main || !main.querySelector('form')) return null;
  $$('input, textarea, select', main).forEach(el => { if (el.type === 'file' || el.type === 'password' || el.dataset.f) return; out.push([el.name || el.id, el.type, el.type === 'checkbox' ? el.checked : el.value, el.value]); });
  return out;
}
function restoreForm(snap) {
  if (!snap) return;
  const main = $('#main'), fire = (el, ev) => el.dispatchEvent(new Event(ev, { bubbles: true }));
  const grab = () => $$('input, textarea, select', main).filter(el => el.type !== 'file' && el.type !== 'password' && !el.dataset.f);
  /* dynamic rows first: extra course dates, then the people count (which builds the name fields) */
  const wantDates = snap.filter(s => s[0] === 'dates' && s[1] === 'date').length, add = $('#add-date');
  if (add) while ($$('[name=dates][type=date]', main).length < wantDates) add.click();
  const wantNames = snap.filter(s => s[0] === 'name').length, addP = $('#add-person');
  if (addP) while ($$('[name=name]', main).length < wantNames && !addP.disabled) addP.click();
  const seen = {};
  grab().forEach(el => {
    const key = el.name || el.id, n = seen[key] = (seen[key] || 0) + 1, hit = snap.filter(s => s[0] === key)[n - 1];
    if (!hit) return;
    if (el.type === 'checkbox') { el.checked = hit[2]; } else if (el.type === 'radio') { el.checked = hit[2]; } else if (el.type !== 'hidden') { el.value = hit[2]; }
    fire(el, 'input'); if (el.type === 'checkbox') fire(el, 'change');
  });
}
function switchLang(code) {
  const snap = snapshotForm();
  state.lang = code; document.documentElement.lang = state.lang; AM.save(); AM.render(true);
  restoreForm(snap);
}

/* ---- global interactions ---- */
const closeMenu = () => { const el = $('#sidebar'); const inst = el && window.bootstrap && bootstrap.Offcanvas.getInstance(el); if (inst) inst.hide(); };
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'), lang = e.target.closest('[data-lang]');
  if (lang) { switchLang(lang.dataset.lang); return; }
  if (e.target.closest('#sidebar a[href^="#/"]')) closeMenu();
  if (!a) return;
  if (a.dataset.act === 'theme') { state.theme = theme() === 'dark' ? 'light' : 'dark'; AM.save(); applyTheme(); renderShell(); }
  if (a.dataset.act === 'logout') { state.current = null; AM.save(); closeMenu(); AM.notify(t('loggedOut')); AM.go('home'); }
  if (a.dataset.act === 'skip') { const m = $('#main'); m.focus(); m.scrollIntoView(); }
});
document.addEventListener('change', e => { if (e.target.id === 'lang') switchLang(e.target.value); });
document.addEventListener('am:favs', () => { AM.onFavs && AM.onFavs(); });
window.addEventListener('hashchange', () => AM.render());
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (!state.theme) { applyTheme(); renderShell(); } });

/* ---- boot ---- */
document.documentElement.lang = state.lang;
applyTheme();
AM.render();
})();
