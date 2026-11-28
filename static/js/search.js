/* ActiveMatch – search page and provider page */
(() => {
'use strict';
const AM = window.AM, { $, $$, esc, t, tn, ic } = AM, state = AM.state;

const PAGE = 6;
const DEF = { q: '', cat: '', prov: '', loc: '', min: '', max: '', ptype: '', from: '', to: '', spots: '', rating: '', fav: false, acc: false, sort: 'relevance' };
let F = { ...DEF }, pageC = 1, pageP = 1, mode = 'courses';   /* courses are the default view */

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const tokens = q => norm(q).split(/\s+/).filter(Boolean);

function activeCount() {
  return ['q', 'cat', 'prov', 'loc', 'min', 'max', 'ptype', 'from', 'to', 'spots', 'rating'].filter(k => String(F[k] || '') !== '').length + (F.fav ? 1 : 0) + (F.acc ? 1 : 0);
}
const filtersActive = () => activeCount() > 0;
const isSuggestionMode = () => !filtersActive() && F.sort === 'relevance';

/* ---- matching ---- */
function courseScore(c, tk) {
  if (!tk.length) return 0;
  const title = norm(AM.txAll(c, ['title'])), cats = norm((c.categories || []).map(AM.catNames).join(' ')), place = norm(`${c.location} ${AM.txAll(c, ['venue'])}`), prov = norm(AM.providerName(c.owner)), desc = norm(AM.txAll(c, ['description']));
  let score = 0;
  for (const w of tk) {
    let s = 0;
    if (title.includes(w)) s += 4; if (cats.includes(w)) s += 3; if (place.includes(w)) s += 2; if (prov.includes(w)) s += 2; if (desc.includes(w)) s += 1;
    if (!s) return -1; score += s;
  }
  return score;
}
/* course-level filters (everything except text, provider, favourites, rating) */
function coursePassesFilters(c, f) {
  const up = AM.upcomingDates(c); if (!up.length) return false;
  if (f.cat && !(c.categories || []).includes(f.cat)) return false;
  if (f.loc && !norm(`${c.location} ${AM.txAll(c, ['venue'])}`).includes(norm(f.loc))) return false;
  if (f.ptype && (f.ptype === 'lump') !== (c.priceType === 'lump')) return false;
  if (!AM.priceInRange(c, AM.priceRange(f.min, f.max))) return false;
  if (f.acc && !c.accessible) return false;
  const need = +f.spots || 0;
  if (!up.some(d => (!f.from || d >= f.from) && (!f.to || d <= f.to) && AM.freeSpots(c, d) >= need)) return false;
  return true;
}
const courseLevelActive = f => !!(f.cat || f.loc || f.ptype || f.min !== '' || f.max !== '' || f.from || f.to || (+f.spots > 0) || f.acc);

function searchCourses() {
  const tk = tokens(F.q), prof = AM.interestProfile();
  let list = AM.publishedCourses().map(c => ({ c, s: courseScore(c, tk) })).filter(x => x.s >= 0).filter(({ c }) => {
    if (!coursePassesFilters(c, F)) return false;
    if (F.prov && c.owner !== F.prov) return false;
    if (F.fav && !AM.isFav('course', c.id)) return false;
    if (F.rating) { const r = AM.ratingOf(c.id); if (!r.n || r.avg < +F.rating) return false; }
    return true;
  });
  const nd = c => AM.nextDate(c) || '9999';
  const cmp = {
    relevance: (a, b) => (b.s - a.s) || (AM.courseScore(b.c, prof) - AM.courseScore(a.c, prof)) || nd(a.c).localeCompare(nd(b.c)),
    newest: (a, b) => b.c.created - a.c.created,
    priceAsc: (a, b) => AM.cmpPrice(a.c, b.c, false),
    priceDesc: (a, b) => AM.cmpPrice(a.c, b.c, true),
    dateAsc: (a, b) => nd(a.c).localeCompare(nd(b.c)),
    titleAsc: (a, b) => AM.tx(a.c, 'title').localeCompare(AM.tx(b.c, 'title'), state.lang),
    rating: (a, b) => (AM.ratingOf(b.c.id).avg - AM.ratingOf(a.c.id).avg) || (AM.ratingOf(b.c.id).n - AM.ratingOf(a.c.id).n)
  }[F.sort] || (() => 0);
  return list.sort(cmp).map(x => x.c);
}
function searchProviders() {
  const tk = tokens(F.q), prof = AM.interestProfile(), pub = AM.publishedCourses();
  const lvl = courseLevelActive(F);
  const list = AM.providerList().map(p => {
    const theirs = pub.filter(c => c.owner === p.id);
    const acts = norm((p.activities || []).map(AM.catNames).join(' '));
    const hay = norm(`${p.name} ${AM.txAll(p, ['description'])} ${acts} ${p.address || ''}`);
    let s = 0, ok = true;
    for (const w of tk) {
      let k = 0;
      if (norm(p.name).includes(w)) k += 4;
      if (acts.includes(w)) k += 3;
      if (hay.includes(w)) k += 1;
      if (theirs.some(c => courseScore(c, [w]) >= 0)) k += 1;
      if (!k) { ok = false; break; } s += k;
    }
    return { p, s, ok, theirs };
  }).filter(({ p, ok, theirs }) => {
    if (!ok) return false;
    if (F.prov && p.id !== F.prov) return false;
    if (F.cat && !(p.activities || []).includes(F.cat) && !theirs.some(c => (c.categories || []).includes(F.cat))) return false;
    if (F.loc && !norm(p.address).includes(norm(F.loc)) && !theirs.some(c => norm(`${c.location} ${AM.txAll(c, ['venue'])}`).includes(norm(F.loc)))) return false;
    if (lvl && !theirs.some(c => coursePassesFilters(c, F))) return false;
    if (F.fav && !AM.isFav('provider', p.id)) return false;
    if (F.rating) { const r = AM.providerRating(p.id); if (!r.n || r.avg < +F.rating) return false; }
    return true;
  });
  const cmp = {
    relevance: (a, b) => (b.s - a.s) || (AM.providerScore(b.p, prof) - AM.providerScore(a.p, prof)),
    titleAsc: (a, b) => a.p.name.localeCompare(b.p.name),
    rating: (a, b) => AM.providerRating(b.p.id).avg - AM.providerRating(a.p.id).avg
  }[F.sort] || ((a, b) => (b.s - a.s) || (AM.providerScore(b.p, prof) - AM.providerScore(a.p, prof)));
  return list.sort(cmp).map(x => x.p);
}

/* ---- view ---- */
function chipList() {
  const c = [], pr = AM.priceRange(F.min, F.max);
  const add = (k, label) => c.push(`<button type="button" class="chip" data-clear="${k}" aria-label="${esc(t('removeFilter', { name: label }))}">${esc(label)} ${ic('x')}</button>`);
  if (F.q) add('q', `“${F.q}”`);
  if (F.cat) add('cat', AM.catLabel(F.cat));
  if (F.prov) add('prov', AM.providerName(F.prov));
  if (F.loc) add('loc', `${t('location')}: ${F.loc}`);
  if (F.ptype) add('ptype', F.ptype === 'lump' ? t('lumpSum') : t('perPerson'));
  if (pr.invalid) { /* error is shown next to the fields; not applied */ }
  else if (pr.lo !== null && pr.hi !== null) { add('min', `CHF ${pr.lo}–${pr.hi}`); }
  else { if (pr.lo !== null) add('min', `≥ CHF ${pr.lo}`); if (pr.hi !== null) add('max', `≤ CHF ${pr.hi}`); }
  if (F.from) add('from', `${t('dateFrom')}: ${AM.fmtDate(F.from)}`);
  if (F.to) add('to', `${t('dateTo')}: ${AM.fmtDate(F.to)}`);
  if (+F.spots > 0) add('spots', `${t('spots')}: ${F.spots}`);
  if (F.rating) add('rating', `★ ${F.rating}+`);
  if (F.fav) add('fav', t('onlyFavourites'));
  if (F.acc) add('acc', t('onlyAccessible'));
  return c.length ? `${c.join('')}<button type="button" class="chip clear" data-clear="all">${t('reset')}</button>` : '';
}

function filterInner() {
  const provs = [['', t('allProviders')], ...AM.providerList().map(p => [p.id, p.name])];
  const cats = [['', t('allCategories')], ...AM.allCategories().map(x => [x, AM.catLabel(x)])];
  return `<div class="filters">
    ${AM.fSel(t('sort'), 'sort', [['relevance', t('sortRelevance')], ['dateAsc', t('dateAsc')], ['priceAsc', t('priceAsc')], ['priceDesc', t('priceDesc')], ['rating', t('sortRating')], ['newest', t('newest')], ['titleAsc', t('titleAsc')]], F.sort)}
    ${AM.fSel(t('category'), 'cat', cats, F.cat)}
    ${AM.fSel(t('provider'), 'prov', provs, F.prov)}
    ${AM.fIn(t('location'), 'loc', F.loc, 'text', `placeholder="${esc(t('locationHint'))}"`)}
    ${AM.fSel(t('priceType'), 'ptype', [['', t('anyPriceType')], ['person', t('perPerson')], ['lump', t('lumpSum')]], F.ptype)}
    <div class="fgroup"><div class="form-label">${t('price')} (CHF)</div><div class="pair">
      <input class="form-control" data-f="min" type="number" min="0" step="1" inputmode="decimal" placeholder="${esc(t('from'))}" aria-label="${esc(t('from'))}" value="${esc(F.min)}">
      <input class="form-control" data-f="max" type="number" min="0" step="1" inputmode="decimal" placeholder="${esc(t('to'))}" aria-label="${esc(t('to'))}" value="${esc(F.max)}"></div><div class="field-error" id="price-error" role="alert"></div></div>
    <div class="fgroup"><div class="pair stack">
      <div><label class="form-label" for="ff-from">${t('dateFrom')}</label><input class="form-control" id="ff-from" data-f="from" type="date" value="${esc(F.from)}"></div>
      <div><label class="form-label" for="ff-to">${t('dateTo')}</label><input class="form-control" id="ff-to" data-f="to" type="date" value="${esc(F.to)}"></div></div></div>
    ${AM.fIn(t('spots'), 'spots', F.spots, 'number', 'min="0" step="1" inputmode="numeric"')}
    ${AM.fSel(t('minRating'), 'rating', [['', t('anyRating')], ['3', '★ 3+'], ['4', '★ 4+'], ['4.5', '★ 4.5+']], F.rating)}
    <div class="fgroup">${AM.fCheck(`${ic('heart')} ${t('onlyFavourites')}`, 'fav', F.fav)}</div>
    <div class="fgroup"><button type="button" class="btn btn-outline-secondary w-100" data-clear="all">${t('reset')}</button></div>
  </div>`;
}

function section(id, title, count, sub, body, pager) {
  return `<section class="result-section" id="${id}"><div class="section-head"><h2>${esc(title)}${count != null ? ` <span class="count-text">(${count})</span>` : ''}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${body}${pager}</section>`;
}

const priceSorted = () => F.sort === 'priceAsc' || F.sort === 'priceDesc';
/* when sorting by price, kinds of price are shown under their own headings */
function priceGrouped(list) {
  const label = { 0: t('priceGroupFree'), 1: t('priceGroupPerson'), 2: t('priceGroupLump') };
  let last = -1;
  return list.map(c => { const g = AM.priceGroup(c); const head = g !== last ? `<h3 class="group-label">${esc(label[g])}</h3>` : ''; last = g; return head + AM.courseCard(c); }).join('');
}
function renderResults() {
  if (!$('#results')) return;   /* page was left while a debounced search was pending */
  const sug = isSuggestionMode(), u = AM.current();
  const provs = searchProviders(), courses = searchCourses();
  pageP = AM.clampPage(pageP, provs.length, PAGE); pageC = AM.clampPage(pageC, courses.length, PAGE);
  const hint = u ? t('suggestionsPersonal') : t('suggestionsGuest');
  const favGuest = F.fav && !u;
  const loginHint = AM.empty(t('favLoginHint'), 'heart', `<a class="btn btn-primary btn-sm" href="#/login">${t('login')}</a>`);
  let body;
  if (favGuest) body = loginHint;
  else if (mode === 'providers') {
    body = section('sec-providers', sug ? t('suggestedProviders') : t('providers'), sug ? null : provs.length, sug ? hint : '',
      provs.length ? `<div class="results-grid">${AM.slice(provs, pageP, PAGE).map(AM.providerCard).join('')}</div>` : AM.empty(t('noProviders'), 'users', filtersActive() ? `<button type="button" class="btn btn-outline-secondary btn-sm" data-clear="all">${t('reset')}</button>` : ''),
      AM.pagination('p', pageP, provs.length, PAGE));
  } else {
    body = section('sec-courses', sug ? t('suggestedCourses') : t('courses'), sug ? null : courses.length, sug ? hint : tn('coursesFound', courses.length),
      courses.length ? `<div class="results-grid">${priceSorted() ? priceGrouped(AM.slice(courses, pageC, PAGE)) : AM.slice(courses, pageC, PAGE).map(AM.courseCard).join('')}</div>` : AM.empty(t('noResults'), 'search', filtersActive() ? `<button type="button" class="btn btn-outline-secondary btn-sm" data-clear="all">${t('reset')}</button>` : ''),
      AM.pagination('c', pageC, courses.length, PAGE));
  }
  $('#mode').innerHTML = `<div class="mode-tabs" role="tablist" aria-label="${esc(t('searchFor'))}"><span class="mode-label">${t('searchFor')}</span>${[['courses', t('courses'), courses.length], ['providers', t('providers'), provs.length]].map(([k, l, n]) => `<button type="button" role="tab" class="mode-tab ${mode === k ? 'on' : ''}" aria-selected="${mode === k}" data-mode="${k}">${esc(l)} <span class="count-pill static">${n}</span></button>`).join('')}</div>`;
  /* hints: price range error, price kinds when sorting by price */
  const pr = AM.priceRange(F.min, F.max), notes = [], perr = $('#price-error');
  const msg = pr.invalid ? t('priceError', { min: pr.lo, max: pr.hi }) : '';
  if (perr) perr.textContent = msg;
  $$('[data-f=min],[data-f=max]').forEach(el => { el.classList.toggle('is-invalid', pr.invalid); el.setAttribute('aria-invalid', pr.invalid ? 'true' : 'false'); });
  if (pr.invalid) notes.push(`<div class="alert alert-danger py-2 mb-3" role="alert">${esc(msg)}</div>`);
  if (priceSorted() && mode === 'courses' && new Set(courses.map(AM.priceGroup)).size > 1) notes.push(`<div class="alert alert-info py-2 mb-3" role="status">${t('priceSortHint')}</div>`);
  $('#hints').innerHTML = notes.join('');
  $('#results').innerHTML = body;
  $('#chips').innerHTML = chipList();
  $('#catpills').innerHTML = AM.allCategories().map(k => `<button type="button" class="cat-pill ${F.cat === k ? 'on' : ''}" data-pill="${esc(k)}" aria-pressed="${F.cat === k}">${esc(AM.catLabel(k))}</button>`).join('');
  const pill = $('.filter-toggle .count-pill'), n = activeCount();
  if (pill) { pill.textContent = n; pill.hidden = !n; }
}

const accToggle = () => `<label class="quick-toggle" for="ff-acc"><input class="form-check-input" type="checkbox" id="ff-acc" data-f="acc" ${F.acc ? 'checked' : ''}>${ic('accessible')}<span class="qt-text"><strong>${t('onlyAccessible')}</strong><small>${t('accessibleHint')}</small></span></label>`;

function html() {
  /* deep links from the home page: #/search?cat=Music or #/search?q=yoga */
  const qs = location.hash.split('?')[1] || '';
  if (qs) { const p = new URLSearchParams(qs); F = { ...DEF, cat: p.get('cat') || '', q: p.get('q') || '', acc: p.get('acc') === '1' }; pageC = pageP = 1; mode = 'courses'; history.replaceState(null, '', '#/search'); }
  const n = activeCount();
  return `<div id="search-page"><section class="hero"><span class="sun" aria-hidden="true"></span><div class="inner"><span class="hero-eyebrow">${esc(t('heroEyebrow'))}</span><h1>${esc(t('searchTitle'))}</h1><p>${esc(t('searchIntro'))}</p>
  <div class="searchbar" role="search"><div class="field-wrap">${ic('search')}<input class="form-control" id="q" data-f="q" type="search" autocomplete="off" placeholder="${esc(t('searchPlaceholder'))}" value="${esc(F.q)}" aria-label="${esc(t('searchPlaceholder'))}"></div><button type="button" class="btn btn-primary" id="searchbtn">${t('find')}</button></div>
  <div class="cat-pills" id="catpills" role="group" aria-label="${esc(t('category'))}"></div></div></section>
  <div class="catalog">
    <aside>${AM.filterPanel('filters', filterInner(), n, '', accToggle())}</aside>
    <div class="catalog-main"><div id="mode"></div><div class="chips" id="chips"></div><div id="hints" aria-live="polite"></div><div id="results"></div></div>
  </div></div>`;
}

function mount() {
  const page = $('#search-page');
  const read = () => { F = { ...DEF, ...AM.readFilters(page) }; pageC = pageP = 1; renderResults(); };
  const lazy = AM.debounce(read, 180);
  page.addEventListener('input', e => { if (e.target.matches('[data-f]') && e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') lazy(); });
  page.addEventListener('change', e => { if (e.target.matches('[data-f]') && (e.target.tagName === 'SELECT' || e.target.type === 'checkbox')) read(); });
  $('#searchbtn').onclick = read;
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); read(); } });
  page.addEventListener('click', e => {
    const pill = e.target.closest('[data-pill]');
    if (pill) { F.cat = F.cat === pill.dataset.pill ? '' : pill.dataset.pill; pageC = pageP = 1; const sel = $('#ff-cat'); if (sel) sel.value = F.cat; renderResults(); return; }
    const md = e.target.closest('[data-mode]');
    if (md) { mode = md.dataset.mode; renderResults(); return; }
    const clr = e.target.closest('[data-clear]');
    if (clr) {
      const k = clr.dataset.clear;
      if (k === 'all') F = { ...DEF };
      else { F[k] = DEF[k]; if (k === 'min' && F.max !== '' && clr.textContent.includes('–')) F.max = DEF.max; }
      pageC = pageP = 1;
      $$('[data-f]', page).forEach(el => { const v = F[el.dataset.f]; if (el.type === 'checkbox') el.checked = !!v; else el.value = v; });
      renderResults(); return;
    }
    const pg = e.target.closest('[data-pg]');
    if (pg) {
      const n = +pg.dataset.page; if (pg.dataset.pg === 'p') pageP = n; else pageC = n;
      renderResults();
      const sec = $('#mode'); if (sec) { const y = sec.getBoundingClientRect().top + window.scrollY - 76; window.scrollTo({ top: y, behavior: 'smooth' }); }
    }
  });
  AM.onFavs = () => { if (F.fav) renderResults(); };
  renderResults();
}
AM.views.search = { title: () => t('search'), html, mount };

/* ---- saved list ---- */
function favHtml() {
  const u = AM.current();
  const ids = type => state.favorites.filter(f => f.user === u.id && f.type === type).map(f => f.id);
  const courses = ids('course').map(AM.courseById).filter(Boolean), provs = ids('provider').map(AM.userById).filter(Boolean);
  const grid = (list, fn) => `<div class="results-grid">${list.map(fn).join('')}</div>`;
  const body = !courses.length && !provs.length
    ? AM.empty(t('favEmpty'), 'heart', `<a class="btn btn-primary btn-sm" href="#/search">${t('favGoSearch')}</a>`)
    : (courses.length ? `<section class="result-section"><div class="section-head"><h2>${t('favCoursesH')} <span class="count-text">(${courses.length})</span></h2></div>${grid(courses, AM.courseCard)}</section>` : '')
      + (provs.length ? `<section class="result-section"><div class="section-head"><h2>${t('favProvidersH')} <span class="count-text">(${provs.length})</span></h2></div>${grid(provs, AM.providerCard)}</section>` : '');
  return `<div id="fav-page">${AM.pageHead(t('favTitle'), t('favIntro'))}${body}</div>`;
}
AM.views.favourites = { auth: true, title: () => t('favTitle'), html: favHtml, mount: () => { AM.onFavs = () => { const m = $('#main'); m.innerHTML = favHtml(); }; } };

/* ---- gallery (shared by course + provider page) ---- */
AM.gallery = (o, alt) => {
  const imgs = AM.imagesOf(o);
  return `<div class="gallery" data-gallery><img class="gallery-main" src="${esc(imgs[0])}" alt="${esc(alt)}">${imgs.length > 1 ? `<div class="gallery-thumbs">${imgs.map((s, i) => `<button type="button" class="${i ? '' : 'on'}" data-thumb="${i}" aria-label="${esc(t('showImage', { n: i + 1 }))}"><img src="${esc(s)}" alt=""></button>`).join('')}</div>` : ''}</div>`;
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-thumb]'); if (!b) return;
  const g = b.closest('[data-gallery]'); g.querySelector('.gallery-main').src = b.querySelector('img').src;
  $$('[data-thumb]', g).forEach(x => x.classList.toggle('on', x === b));
});

/* ---- provider page ---- */
function providerHtml({ id }) {
  const p = AM.userById(id);
  if (!p || p.role !== 'provider') return AM.pageHead(t('provider')) + AM.empty(t('notFound'), 'search', `<a class="btn btn-primary btn-sm" href="#/search">${t('backToSearch')}</a>`);
  const mine = AM.current()?.id === p.id, r = AM.providerRating(p.id);
  const courses = AM.publishedCourses().filter(c => c.owner === p.id).sort((a, b) => (AM.nextDate(a) || '9999').localeCompare(AM.nextDate(b) || '9999'));
  const site = /^https?:\/\//i.test(p.website || '') ? p.website : '';
  const contact = `<ul class="contact-list">
    ${p.address ? `<li>${ic('pin')}<span>${esc(p.address)}</span></li>` : ''}
    ${p.phone ? `<li>${ic('phone')}<span><a href="tel:${esc(p.phone.replace(/[^\d+]/g, ''))}">${esc(p.phone)}</a>${p.phoneHours ? `<br><small class="muted">${esc(t('phoneHours'))}: ${esc(p.phoneHours)}</small>` : ''}</span></li>` : ''}
    ${(p.contactEmail || p.email) ? `<li>${ic('mail')}<a href="mailto:${esc(p.contactEmail || p.email)}">${esc(p.contactEmail || p.email)}</a></li>` : ''}
    ${site ? `<li>${ic('home')}<a href="${esc(site)}" target="_blank" rel="noopener noreferrer">${esc(site.replace(/^https?:\/\//i, ''))}</a></li>` : ''}</ul>`;
  return `<div class="crumbs"><a href="#/search">${t('search')}</a>${ic('right')}<span>${esc(p.name)}</span></div>
  <div class="page-head"><div><h1>${esc(p.name)}</h1><p>${AM.stars(r.avg, r.n)}</p></div><div class="head-actions">${mine ? `<a class="btn btn-outline-secondary" href="#/settings">${ic('edit')} ${t('editProfile')}</a>` : AM.favBtn('provider', p.id, '', true)}</div></div>
  <div class="detail"><div>
    ${AM.gallery(p, p.name)}
    <section><h2>${t('aboutProvider')}</h2><p class="pre-line">${esc(AM.tx(p, 'description') || '—')}</p>${AM.tags(AM.catLabels(p.activities))}</section>
    <section><h2>${t('courses')} <span class="count-text">(${courses.length})</span></h2>${courses.length ? `<div class="results-grid">${courses.map(AM.courseCard).join('')}</div>` : AM.empty(t('noCourses'), 'calendar')}</section>
  </div><aside><div class="summary"><h2 class="h5 mb-3">${t('contact')}</h2>${contact}${mine ? '' : `<a class="btn btn-primary w-100 mt-2" href="mailto:${esc(p.contactEmail || p.email)}">${ic('mail')} ${t('contactProvider')}</a>`}</div></aside></div>`;
}
AM.views.provider = { title: a => AM.userById(a.id)?.name || t('provider'), html: providerHtml };
})();
