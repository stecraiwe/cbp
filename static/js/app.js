/* ActiveMatch – application shell (navigation, theme, language) and hash router */
(() => {
'use strict';
const AM = window.AM, { $, $$, esc, t, ic } = AM, state = AM.state;

/* ---- theme ---- */
const prefersDark = () => window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
const theme = () => state.theme || (prefersDark() ? 'dark' : 'light');
const applyTheme = () => { document.documentElement.dataset.bsTheme = theme(); const m = $('meta[name=theme-color]'); if (m) m.content = theme() === 'dark' ? '#151c23' : '#ffffff'; };

/* ---- route helpers ---- */
const parseHash = () => {
  const raw = decodeURIComponent((location.hash || '').replace(/^#\/?/, '')).split('?')[0];
  const [name, ...rest] = raw.split('/');
  return { name: name || 'search', id: rest[0] || '' };
};
const GROUP = { search: 'search', course: 'search', provider: 'search', bookings: 'bookings', booking: 'bookings', manage: 'manage', 'new-course': 'manage', edit: 'manage', attendees: 'manage', settings: 'settings', profile: 'settings' };
const newBookings = () => { const u = AM.current(); if (!u || u.role !== 'provider') return 0; return state.bookings.filter(b => b.owner === u.id && b.status === 'confirmed' && b.created > (u.bookingsSeenAt || 0)).length; };

/* ---- shell ---- */
function renderShell() {
  const u = AM.current(), active = GROUP[parseHash().name] || '', dark = theme() === 'dark', n = newBookings();
  const links = [['search', t('search'), 'search']];
  if (u) { links.push(['bookings', t('bookings'), 'calendar']); if (u.role === 'provider') links.push(['manage', t('manage'), 'grid']); }
  const badge = (p) => p === 'bookings' && n ? `<span class="count">${n}</span>` : '';

  $('#nav').innerHTML = links.map(([p, l]) => `<li><a href="#/${p}" class="${active === p ? 'active' : ''}" ${active === p ? 'aria-current="page"' : ''}>${esc(l)}${badge(p)}</a></li>`).join('');

  const themeLabel = dark ? t('lightMode') : t('darkMode');
  const themeBtn = `<button type="button" class="iconbtn" data-act="theme" aria-label="${esc(themeLabel)}" title="${esc(themeLabel)}">${ic(dark ? 'sun' : 'moon')}</button>`;
  $('#actions').innerHTML = `<select id="lang" class="form-select form-select-sm lang-select" aria-label="${esc(t('language'))}"><option value="en" ${state.lang === 'en' ? 'selected' : ''}>EN</option><option value="de" ${state.lang === 'de' ? 'selected' : ''}>DE</option></select>${themeBtn}<span class="vsep" aria-hidden="true"></span>`
    + (u ? `<a class="iconbtn ${active === 'settings' ? 'show' : ''}" href="#/settings" aria-label="${esc(t('settings') + ' – ' + u.name)}" title="${esc(t('settings') + ' – ' + u.name)}">${ic('gear')}</a><button type="button" class="btn btn-sm btn-outline-secondary" data-act="logout">${ic('logout')} ${t('logout')}</button>`
      : `<a class="btn btn-sm btn-outline-secondary" href="#/login">${t('login')}</a><a class="btn btn-sm btn-primary" href="#/register">${t('register')}</a>`);

  const item = (href, icon, label, cls = '', extra = '') => `<li><a href="${href}" class="${cls}" ${extra}>${ic(icon)}<span>${esc(label)}</span>${extra.includes('data-badge') ? '' : ''}</a></li>`;
  $('#mobile-body').innerHTML = `
    ${u ? `<div class="sidebar-user"><span class="avatar">${esc(AM.initials(u.name))}</span><div class="min-w-0"><div class="fw-bold text-truncate">${esc(u.name)}</div><div class="small muted">${esc(t(u.role))}</div></div></div>` : ''}
    <ul class="sidenav">${links.map(([p, l, i]) => `<li><a href="#/${p}" class="${active === p ? 'active' : ''}">${ic(i)}<span>${esc(l)}</span>${badge(p)}</a></li>`).join('')}${u ? `<li><a href="#/settings" class="${active === 'settings' ? 'active' : ''}">${ic('gear')}<span>${t('settings')}</span></a></li>` : ''}</ul>
    <div class="sidebar-prefs">
      <div class="pref-row"><span>${t('language')}</span><div class="seg" role="group" aria-label="${esc(t('language'))}"><button type="button" class="btn btn-sm btn-outline-secondary ${state.lang === 'en' ? 'active' : ''}" data-lang="en" aria-pressed="${state.lang === 'en'}">English</button><button type="button" class="btn btn-sm btn-outline-secondary ${state.lang === 'de' ? 'active' : ''}" data-lang="de" aria-pressed="${state.lang === 'de'}">Deutsch</button></div></div>
      <div class="pref-row"><span>${t('appearance')}</span><button type="button" class="btn btn-sm btn-outline-secondary" data-act="theme">${ic(dark ? 'sun' : 'moon')} ${esc(themeLabel)}</button></div>
    </div>
    <ul class="sidenav">${u ? `<li><button type="button" data-act="logout">${ic('logout')}<span>${t('logout')}</span></button></li>` : `<li><a href="#/login">${ic('login')}<span>${t('login')}</span></a></li><li><a href="#/register">${ic('user')}<span>${t('register')}</span></a></li>`}</ul>
    <div class="sidebar-legal"><a href="#/terms">${t('terms')}</a> · <a href="#/privacy">${t('privacy')}</a> · <a href="#/imprint">${t('imprint')}</a></div>`;

  $('#menu-btn').setAttribute('aria-label', t('menu'));
  $('#sidebar-title').textContent = 'ActiveMatch';
  $('#sidebar-close').setAttribute('aria-label', t('close'));
  $('#footer-links').innerHTML = `<a href="#/terms">${t('terms')}</a> · <a href="#/privacy">${t('privacy')}</a> · <a href="#/imprint">${t('imprint')}</a>`;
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
  if (name === 'logout') { state.current = null; AM.save(); location.replace('#/search'); return; }
  const v = AM.views[name];
  if (v && v.redirect) { location.replace('#/' + v.redirect); return; }
  if (v && v.auth && !u) { AM.returnTo = location.hash; AM.notify(t('loginRequired')); location.replace('#/login'); return; }
  if (v && v.role && u && u.role !== v.role) { location.replace('#/search'); return; }
  if (v && v.role && !u) { AM.returnTo = location.hash; location.replace('#/login'); return; }
  if (v && v.owns) { const c = AM.courseById(id); if (c && c.owner !== u.id) { location.replace('#/manage'); return; } }
  if ((name === 'login' || name === 'register') && u) { location.replace('#/search'); return; }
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

/* ---- global interactions ---- */
const closeMenu = () => { const el = $('#sidebar'); const inst = el && window.bootstrap && bootstrap.Offcanvas.getInstance(el); if (inst) inst.hide(); };
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'), lang = e.target.closest('[data-lang]');
  if (lang) { state.lang = lang.dataset.lang; document.documentElement.lang = state.lang; AM.save(); AM.render(true); return; }
  if (e.target.closest('#sidebar a[href^="#/"]')) closeMenu();
  if (!a) return;
  if (a.dataset.act === 'theme') { state.theme = theme() === 'dark' ? 'light' : 'dark'; AM.save(); applyTheme(); renderShell(); }
  if (a.dataset.act === 'logout') { state.current = null; AM.save(); closeMenu(); AM.notify(t('loggedOut')); AM.go('search'); }
  if (a.dataset.act === 'skip') { const m = $('#main'); m.focus(); m.scrollIntoView(); }
});
document.addEventListener('change', e => { if (e.target.id === 'lang') { state.lang = e.target.value; document.documentElement.lang = state.lang; AM.save(); AM.render(true); } });
document.addEventListener('am:favs', () => { AM.onFavs && AM.onFavs(); });
window.addEventListener('hashchange', () => AM.render());
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (!state.theme) { applyTheme(); renderShell(); } });

/* ---- boot ---- */
document.documentElement.lang = state.lang;
applyTheme();
AM.render();
})();
