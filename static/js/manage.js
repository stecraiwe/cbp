/* ActiveMatch – provider area: manage courses, course form, attendees */
(() => {
'use strict';
const AM = window.AM, { $, $$, esc, t, tn, ic } = AM, state = AM.state;

const PAGE = 5;
const DEF = { q: '', status: 'all', time: 'all', cat: '', loc: '', min: '', max: '', ptype: '', occ: 'all', sort: 'newest' };
let M = { ...DEF }, page = 1;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const own = () => state.courses.filter(c => c.owner === AM.current().id);

/* occupancy over upcoming sessions – same numbers feed the text, the progress bar, the attendee badge and the stats */
function occupancy(c) {
  const cap = AM.totalPlaces(c), booked = AM.bookedPlaces(c), up = AM.upcomingDates(c);
  return { cap, booked, pct: cap ? Math.round(booked / cap * 100) : 0, full: up.some(d => AM.freeSpots(c, d) === 0), freeAny: up.some(d => AM.freeSpots(c, d) > 0) };
}
function filtered() {
  const tk = norm(M.q).split(/\s+/).filter(Boolean);
  const list = own().filter(c => {
    const hay = norm(`${AM.txAll(c, ['title', 'description', 'venue'])} ${c.location} ${(c.categories || []).map(AM.catNames).join(' ')}`);
    if (!tk.every(w => hay.includes(w))) return false;
    if (M.status !== 'all' && (c.status || 'published') !== M.status) return false;
    const up = AM.upcomingDates(c).length > 0;
    if (M.time === 'upcoming' && !up) return false; if (M.time === 'past' && up) return false;
    if (M.cat && !(c.categories || []).includes(M.cat)) return false;
    if (M.loc && !norm(`${c.location} ${AM.txAll(c, ['venue'])}`).includes(norm(M.loc))) return false;
    if (M.ptype && (M.ptype === 'lump') !== (c.priceType === 'lump')) return false;
    if (!AM.priceInRange(c, AM.priceRange(M.min, M.max))) return false;
    const o = occupancy(c);
    if (M.occ === 'none' && o.booked > 0) return false; if (M.occ === 'some' && o.booked === 0) return false;
    if (M.occ === 'full' && !o.full) return false; if (M.occ === 'free' && !o.freeAny) return false;
    return true;
  });
  const nd = c => AM.nextDate(c) || '9999';
  const cmp = {
    newest: (a, b) => b.created - a.created,
    dateAsc: (a, b) => nd(a).localeCompare(nd(b)),
    titleAsc: (a, b) => AM.tx(a, 'title').localeCompare(AM.tx(b, 'title'), state.lang),
    titleDesc: (a, b) => AM.tx(b, 'title').localeCompare(AM.tx(a, 'title'), state.lang),
    priceAsc: (a, b) => AM.cmpPrice(a, b, false), priceDesc: (a, b) => AM.cmpPrice(a, b, true),
    booked: (a, b) => occupancy(b).booked - occupancy(a).booked,
    rating: (a, b) => AM.ratingOf(b.id).avg - AM.ratingOf(a.id).avg
  }[M.sort] || (() => 0);
  return list.sort(cmp);
}
const activeCount = () => ['q', 'cat', 'loc', 'min', 'max', 'ptype'].filter(k => String(M[k]) !== '').length + (M.status !== 'all') + (M.time !== 'all') + (M.occ !== 'all');

function stats() {
  const l = own(), pub = l.filter(c => c.status !== 'draft'), up = l.flatMap(c => AM.upcomingDates(c).map(d => ({ c, d })));
  const booked = up.reduce((n, x) => n + AM.bookedCount(x.c.id, x.d), 0), cap = up.reduce((n, x) => n + (+x.c.capacity || 0), 0);
  const rev = state.bookings.filter(b => b.owner === AM.current().id && b.status === 'confirmed').reduce((n, b) => n + (+b.total || 0), 0);
  const s = (n, label, extra = '') => `<div class="stat"><span>${n}</span>${label}${extra}</div>`;
  return `<div class="stats">${s(`${pub.length}<small> / ${l.length}</small>`, t('statPublished'))}${s(up.length, t('statSessions'))}${s(`${booked}<small> / ${cap}</small>`, t('statPlaces'))}${s(esc(AM.money(rev)), t('statRevenue'), `<small class="d-block muted">${t('afterFee', { n: (rev * 0.92).toFixed(2) })}</small>`)}</div>`;
}

/* provider home: what is coming up and who booked – instead of recommendations */
function dashPanels() {
  const mine = own().filter(c => (c.status || 'published') === 'published'), u = AM.current();
  const sessions = mine.flatMap(c => AM.upcomingDates(c).map(d => ({ c, d }))).sort((a, b) => a.d.localeCompare(b.d) || (a.c.startTime || '').localeCompare(b.c.startTime || '')).slice(0, 4);
  const next = sessions.length ? `<ul class="dash-list">${sessions.map(({ c, d }) => {
    const b = AM.bookedCount(c.id, d), cap = +c.capacity || 0, full = cap > 0 && b >= cap;
    return `<li><a class="dash-item" href="#/attendees/${esc(c.id)}"><span class="datestamp inline" aria-hidden="true"><b>${AM.parseYmd(d).getDate()}</b><span>${esc(AM.parseYmd(d).toLocaleDateString(AM.locale(), { month: 'short' }).replace('.', ''))}</span></span><span class="di-main"><strong>${esc(AM.tx(c, 'title'))}</strong><span class="muted small">${esc(AM.fmtDate(d, { weekday: 'long' }))} · ${esc(AM.timeRange(c))}</span></span><span class="di-side"><span class="small">${t('placesOfBooked', { b, c: cap })}</span>${full ? `<span class="badge text-bg-warning">${t('sessionFull')}</span>` : b === 0 ? `<span class="badge text-bg-secondary">${t('sessionEmpty')}</span>` : ''}</span></a></li>`;
  }).join('')}</ul>` : `<p class="muted mb-0">${t('dashNoNext')}</p>`;
  const latest = state.bookings.filter(b => b.owner === u.id).sort((a, b) => b.created - a.created).slice(0, 5);
  const lat = latest.length ? `<ul class="dash-list">${latest.map(b => {
    const who = AM.bookerOf(b), places = b.attendees.length * b.dates.length;
    return `<li><a class="dash-item" href="#/booking/${esc(b.id)}"><span class="di-main"><strong>${esc(who ? who.name : '—')}${who && who.guest ? ` <span class="badge text-bg-secondary">${t('guest')}</span>` : ''}</strong><span class="muted small">${esc(AM.bookingTitle(b))} · ${b.dates.map(d => esc(AM.fmtDate(d))).join(', ')}</span></span><span class="di-side"><span class="small">${tn('nPlaces', places)}</span>${b.status === 'cancelled' ? `<span class="badge text-bg-secondary">${t('cancelled')}</span>` : ''}</span></a></li>`;
  }).join('')}</ul><a class="btn btn-outline-secondary btn-sm mt-2" href="#/bookings">${t('dashAll')}</a>` : `<p class="muted mb-0">${t('dashNoLatest')}</p>`;
  return `<div class="dash-grid"><section class="panel"><h2 class="h5">${t('dashNext')}</h2>${next}</section><section class="panel"><h2 class="h5">${t('dashLatest')}</h2>${lat}</section></div>
  <details class="figures-help"><summary>${ic('chart')} ${t('figuresHelpTitle')}</summary><p>${t('figuresHelp')}</p></details>`;
}

function row(c) {
  const o = occupancy(c), up = AM.upcomingDates(c), r = AM.ratingOf(c.id), draft = c.status === 'draft';
  return `<article class="course-row" data-id="${esc(c.id)}">
    <a href="#/course/${esc(c.id)}"><img class="cover" loading="lazy" src="${esc(AM.coverOf(c))}" alt=""></a>
    <div class="min-w-0"><div class="d-flex flex-wrap gap-2 align-items-center mb-1"><h3 class="mb-0 course-title"><a class="plain" href="#/course/${esc(c.id)}">${esc(AM.tx(c, 'title'))}</a></h3>${draft ? `<span class="badge text-bg-warning">${t('draft')}</span>` : `<span class="badge text-bg-success">${t('published')}</span>`}${!up.length ? `<span class="badge text-bg-secondary">${t('ended')}</span>` : ''}</div>
      <div class="meta meta-row"><span>${ic('pin')} ${esc(c.location)}</span><span>${esc(AM.catLabels(c.categories).join(' · '))}</span><span class="price">${(+c.price) === 0 ? t('freeOfCharge') : AM.priceLabel(c)}</span>${AM.stars(r.avg, r.n)}</div>
      <div class="datechips my-2">${[...(c.dates || [])].sort().slice(0, 5).map(d => `<span class="datechip ${d < AM.today() ? 'full' : ''}">${esc(AM.fmtDate(d, { day: 'numeric', month: 'short' }))}</span>`).join('')}${(c.dates || []).length > 5 ? `<span class="datechip more">+${c.dates.length - 5}</span>` : ''}</div>
      ${up.length ? `<div class="small muted" title="${esc(t('placesBookedHint'))}">${t('placesBooked', { b: o.booked, c: o.cap })}</div><progress class="meter ${o.pct >= 100 ? 'full' : o.pct >= 80 ? 'low' : ''}" max="100" value="${o.pct}" aria-label="${esc(t('occupancy'))}"></progress>` : ''}</div>
    <div class="side"><a class="btn btn-sm btn-primary" href="#/edit/${esc(c.id)}">${ic('edit')} ${t('edit')}</a>
      <a class="btn btn-sm btn-outline-secondary" href="#/attendees/${esc(c.id)}">${ic('users')} ${t('participantsView')} <span class="count-pill static" title="${esc(t('placesBookedHint'))}" aria-label="${esc(t('placesBooked', { b: o.booked, c: o.cap }))}">${o.booked}</span></a>
      <div class="btn-group"><button type="button" class="btn btn-sm btn-outline-secondary" data-act="m-toggle" data-id="${esc(c.id)}" title="${esc(draft ? t('publish') : t('unpublish'))}">${ic(draft ? 'eye' : 'eyeoff')}<span class="d-none d-xl-inline">${draft ? t('publish') : t('unpublish')}</span></button><button type="button" class="btn btn-sm btn-outline-secondary" data-act="m-dup" data-id="${esc(c.id)}" title="${esc(t('duplicate'))}" aria-label="${esc(t('duplicate'))}">${ic('copy')}</button><button type="button" class="btn btn-sm btn-outline-danger" data-act="m-del" data-id="${esc(c.id)}" title="${esc(t('delete'))}" aria-label="${esc(t('delete'))}">${ic('trash')}</button></div></div></article>`;
}
function listHtml(items) {
  if (!items.length) return AM.empty(own().length ? t('noCoursesFiltered') : t('noOwnCourses'), 'calendar', own().length ? `<button type="button" class="btn btn-outline-secondary btn-sm" data-clear="all">${t('reset')}</button>` : `<a class="btn btn-primary btn-sm" href="#/new-course">${ic('plus')} ${t('createCourse')}</a>`);
  page = AM.clampPage(page, items.length, PAGE);
  return `<div class="stack-list">${AM.slice(items, page, PAGE).map(row).join('')}</div>${AM.pagination('m', page, items.length, PAGE)}`;
}

let lastUid = '';
function manageHtml() {
  if (lastUid !== AM.current().id) { lastUid = AM.current().id; M = { ...DEF }; page = 1; }
  const cats = [['', t('allCategories')], ...AM.uniq(own().flatMap(c => c.categories || [])).sort((a, b) => AM.catLabel(a).localeCompare(AM.catLabel(b), state.lang)).map(x => [x, AM.catLabel(x)])];
  const inner = `<div class="filters-grid">
    ${AM.fSel(t('sort'), 'sort', [['newest', t('newest')], ['dateAsc', t('dateAsc')], ['titleAsc', t('titleAsc')], ['titleDesc', t('titleDesc')], ['priceAsc', t('priceAsc')], ['priceDesc', t('priceDesc')], ['booked', t('sortMostBooked')], ['rating', t('sortRating')]], M.sort)}
    ${AM.fSel(t('status'), 'status', [['all', t('all')], ['published', t('published')], ['draft', t('draft')]], M.status)}
    ${AM.fSel(t('when'), 'time', [['all', t('all')], ['upcoming', t('upcoming')], ['past', t('ended')]], M.time)}
    ${AM.fSel(t('category'), 'cat', cats, M.cat)}
    ${AM.fIn(t('location'), 'loc', M.loc)}
    ${AM.fSel(t('priceType'), 'ptype', [['', t('anyPriceType')], ['person', t('perPerson')], ['lump', t('lumpSum')]], M.ptype)}
    ${AM.fSel(t('occupancy'), 'occ', [['all', t('all')], ['none', t('occNone')], ['some', t('occSome')], ['free', t('occFree')], ['full', t('occFull')]], M.occ)}
    <div class="fgroup"><div class="form-label">${t('price')} (CHF)</div><div class="pair"><input class="form-control" data-f="min" type="number" min="0" placeholder="${esc(t('from'))}" aria-label="${esc(t('from'))}" value="${esc(M.min)}"><input class="form-control" data-f="max" type="number" min="0" placeholder="${esc(t('to'))}" aria-label="${esc(t('to'))}" value="${esc(M.max)}"></div></div>
    <div class="fgroup d-flex align-items-end"><button type="button" class="btn btn-outline-secondary w-100" data-clear="all">${t('reset')}</button></div></div>`;
  return `<div id="manage-page">${AM.pageHead(t('manage'), t('manageIntro'), `<a class="btn btn-primary" href="#/new-course">${ic('plus')} ${t('createCourse')}</a>`)}
  ${stats()}
  ${dashPanels()}
  <h2 class="h4 mt-4 mb-3">${t('courses')}</h2>
  <div class="searchbar mb-3"><div class="field-wrap">${ic('search')}<input class="form-control" id="mq" data-f="q" type="search" autocomplete="off" placeholder="${esc(t('searchManage'))}" aria-label="${esc(t('searchManage'))}" value="${esc(M.q)}"></div></div>
  ${AM.filterPanel('mfilters', inner, activeCount(), 'mb-3')}
  <div id="mhint" aria-live="polite"></div><div class="toolbar"><span class="result-count" id="mcount"></span></div><div id="mlist"></div>
  <section class="panel mt-4" id="cat-panel"><h2 class="h6">${t('categoryNames')}</h2><p class="muted small">${t('categoryNamesHelp')}</p>${AM.catTrFields(AM.uniq([...AM.allCategories(), ...own().flatMap(c => c.categories || [])]).sort())}<button type="button" class="btn btn-outline-secondary btn-sm mt-3" data-act="m-cat-save">${t('saveCategoryNames')}</button></section>
  <section class="panel import-export mt-4"><h2 class="h6">${t('backupTitle')}</h2><p class="muted small">${t('backupText')}</p><div class="d-flex flex-wrap gap-2"><button type="button" class="btn btn-outline-secondary" data-act="m-export">${ic('download')} ${t('export')}</button><button type="button" class="btn btn-outline-secondary" data-act="m-export-csv">${ic('download')} ${t('exportCsv')}</button><label class="btn btn-outline-secondary mb-0">${ic('upload')} ${t('import')}<input id="importfile" type="file" accept="application/json,.json" hidden></label></div></section></div>`;
}
function renderList() {
  if (!$('#mlist')) return;
  const items = filtered();
  $('#mcount').textContent = tn('nCourses', items.length);
  $('#mlist').innerHTML = listHtml(items);
  const pr = AM.priceRange(M.min, M.max), notes = [], msg = pr.invalid ? t('priceError', { min: pr.lo, max: pr.hi }) : '';
  if (pr.invalid) notes.push(`<div class="alert alert-danger py-2" role="alert">${esc(msg)}</div>`);
  $$('[data-f=min],[data-f=max]').forEach(el => { el.classList.toggle('is-invalid', pr.invalid); el.setAttribute('aria-invalid', pr.invalid ? 'true' : 'false'); });
  if ((M.sort === 'priceAsc' || M.sort === 'priceDesc') && new Set(items.map(AM.priceGroup)).size > 1) notes.push(`<div class="alert alert-info py-2" role="status">${t('priceSortHint')}</div>`);
  $('#mhint').innerHTML = notes.join('');
  const pill = $('#manage-page .filter-toggle .count-pill'), n = activeCount(); if (pill) { pill.textContent = n; pill.hidden = !n; }
}
function manageMount() {
  const pg = $('#manage-page');
  const read = () => { M = { ...DEF, ...AM.readFilters(pg) }; page = 1; renderList(); };
  const lazy = AM.debounce(read, 180);
  pg.addEventListener('input', e => { if (e.target.matches('[data-f]') && e.target.tagName !== 'SELECT') lazy(); });
  pg.addEventListener('change', e => { if (e.target.matches('[data-f]') && (e.target.tagName === 'SELECT' || e.target.type === 'checkbox')) read(); });
  pg.addEventListener('click', e => {
    if (e.target.closest('[data-clear]')) { M = { ...DEF }; $$('[data-f]', pg).forEach(el => { el.value = M[el.dataset.f] ?? ''; }); page = 1; renderList(); return; }
    const p = e.target.closest('[data-pg]'); if (p) { page = +p.dataset.page; renderList(); $('#mlist').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  $('#importfile').onchange = importCourses;
  renderList();
}
AM.views.manage = { role: 'provider', title: () => t('manage'), html: manageHtml, mount: manageMount };

/* ---- actions ---- */
function deleteCourse(id) {
  const c = AM.courseById(id); if (!c || !AM.isOwner(c)) return;
  const active = state.bookings.filter(b => b.courseId === id && b.status === 'confirmed' && b.dates.some(d => d >= AM.today()));
  if (!confirm(active.length ? t('confirmDeleteWithBookings', { n: active.length }) : t('confirmDelete'))) return;
  active.forEach(b => { b.status = 'cancelled'; b.cancelledAt = Date.now(); b.cancelledBy = 'provider'; });
  state.courses = state.courses.filter(x => x.id !== id);
  state.reviews = state.reviews.filter(r => r.courseId !== id);
  state.favorites = state.favorites.filter(f => !(f.type === 'course' && f.id === id));
  AM.save(); AM.notify(t('courseDeleted')); AM.render(true);
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return; const id = a.dataset.id;
  if (a.dataset.act === 'm-del') deleteCourse(id);
  if (a.dataset.act === 'm-toggle') { const c = AM.courseById(id); if (c && AM.isOwner(c)) { c.status = c.status === 'draft' ? 'published' : 'draft'; AM.save(); AM.notify(c.status === 'draft' ? t('unpublished') : t('published2')); AM.render(true); } }
  if (a.dataset.act === 'm-dup') { const c = AM.courseById(id); if (c && AM.isOwner(c)) { const n = { ...JSON.parse(JSON.stringify(c)), id: AM.uid(), title: `${c.title} (${t('copy')})`, i18n: Object.fromEntries(Object.entries(c.i18n || {}).map(([k, v]) => [k, { ...v, ...(v.title ? { title: `${v.title} (${t('copy')})` } : {}) }])), status: 'draft', dates: [AM.addDays(7)], created: Date.now() }; state.courses.push(n); AM.save(); AM.notify(t('duplicated')); AM.go(`edit/${n.id}`); } }
  if (a.dataset.act === 'm-cat-save') { AM.readCatTr($('#cat-panel')); if (AM.save()) AM.notify(t('categoryNamesSaved')); }
  if (a.dataset.act === 'm-export') exportCourses();
  if (a.dataset.act === 'm-export-csv') {
    const rows = [[t('title'), t('status'), t('location'), t('categories'), t('price'), t('priceType'), t('capacity'), t('courseDates'), t('startTime'), t('duration')]];
    own().forEach(c => rows.push([c.title, c.status || 'published', c.location, (c.categories || []).join('; '), c.price, c.priceType, c.capacity, (c.dates || []).join('; '), c.startTime, c.duration]));
    AM.download('activematch-courses.csv', 'text/csv', AM.csv(rows));
  }
});
function exportCourses() {
  AM.download('activematch-courses.json', 'application/json', JSON.stringify({ format: 'ActiveMatch courses', version: 2, courses: own() }, null, 2));
}
function sanitizeCourse(c, owner) {
  const num = (v, d, min = 0) => { v = Number(v); return Number.isFinite(v) ? Math.max(min, v) : d; };
  return {
    id: AM.uid(), owner, created: Date.now(),
    title: String(c.title || '').trim().slice(0, 160), description: String(c.description || '').slice(0, 4000),
    categories: Array.isArray(c.categories) ? AM.uniq(c.categories.map(x => String(x).trim()).filter(Boolean)) : AM.splitList(c.categories),
    location: String(c.location || '').slice(0, 120), venue: String(c.venue || '').slice(0, 200),
    price: num(c.price, 0), priceType: c.priceType === 'lump' ? 'lump' : 'person', capacity: Math.round(num(c.capacity, 10, 1)),
    startTime: AM.isTime(c.startTime) ? c.startTime : '10:00', duration: Math.round(num(c.duration, 60, 5)), accessible: !!c.accessible,
    status: c.status === 'draft' ? 'draft' : 'published', baseLang: AM.LANGS.some(l => l.code === c.baseLang) ? c.baseLang : 'en',
    i18n: c.i18n && typeof c.i18n === 'object' ? Object.fromEntries(Object.entries(c.i18n).filter(([k]) => AM.LANGS.some(l => l.code === k)).map(([k, v]) => [k, Object.fromEntries(['title', 'description', 'venue'].filter(f => v && v[f]).map(f => [f, String(v[f]).slice(0, f === 'description' ? 4000 : 200)]))])) : {},
    dates: AM.uniq((Array.isArray(c.dates) ? c.dates : [c.date].filter(Boolean)).filter(AM.isDateStr)).sort(),
    images: (Array.isArray(c.images) ? c.images : [c.image]).filter(AM.validImg).slice(0, AM.MAX_IMAGES)
  };
}
async function importCourses(e) {
  const f = e.target.files[0]; if (!f) return;
  try {
    const data = JSON.parse(await f.text()), list = Array.isArray(data) ? data : data.courses; if (!Array.isArray(list)) throw Error();
    const clean = list.map(c => sanitizeCourse(c, AM.current().id)).filter(c => c.title && c.dates.length && c.categories.length);
    if (!clean.length) throw Error();
    state.courses.push(...clean); AM.save(); AM.notify(t('importDone', { n: clean.length })); AM.render(true);
  } catch (err) { AM.notify(t('importError'), 'error'); }
  e.target.value = '';
}

/* ---- course form ---- */
let formImages = [];
const dateRow = (d, isNew) => `<div class="date-input-row"><input class="form-control" type="date" name="dates" value="${esc(d)}" ${isNew ? `min="${AM.today()}"` : ''} required aria-label="${esc(t('date'))}"><button type="button" class="btn btn-outline-danger remove-date" aria-label="${esc(t('removeDate'))}">${ic('x')}</button></div>`;
function imagesHtml() {
  return `<div class="img-grid">${formImages.map((s, i) => `<figure class="img-tile ${i === 0 ? 'is-cover' : ''}"><img src="${esc(s)}" alt="">${i === 0 ? `<figcaption>${t('coverImage')}</figcaption>` : `<button type="button" class="btn btn-sm btn-light make-cover" data-i="${i}">${t('makeCover')}</button>`}<button type="button" class="img-remove" data-i="${i}" aria-label="${esc(t('removeImage'))}">${ic('x')}</button></figure>`).join('')}</div><p class="form-text">${formImages.length} / ${AM.MAX_IMAGES} ${t('images')}</p>`;
}
function formHtml({ id }) {
  const old = state.courses.find(x => x.id === id), c = old || {};
  if (id && !old) return AM.pageHead(t('editCourse')) + AM.empty(t('notFound'), 'search', `<a class="btn btn-primary btn-sm" href="#/manage">${t('manage')}</a>`);
  formImages = [...(c.images || [])];
  const dates = (c.dates && c.dates.length) ? [...c.dates].sort() : [AM.addDays(7)], cats = AM.allCategories();
  return `<div class="crumbs"><a href="#/manage">${t('manage')}</a>${ic('right')}<span>${old ? t('editCourse') : t('createCourse')}</span></div>${AM.pageHead(old ? t('editCourse') : t('createCourse'))}
  <form id="course-form" data-id="${esc(c.id || '')}" class="mw-52" novalidate>
    <section class="panel mb-3"><h2 class="h5">${t('basics')}</h2>
      <h3 class="h6">${t('translations')} <span class="req" aria-hidden="true">*</span></h3>${AM.i18nTabs(c, [{ name: 'title', label: t('title'), max: 160 }, { name: 'description', label: t('description'), rows: 5 }, { name: 'venue', label: t('venueLang') }])}
      <div class="mb-3"><label class="form-label" for="f-categories">${t('categories')} <span class="req">*</span></label><input class="form-control" id="f-categories" name="categories" list="cat-list" value="${esc((c.categories || []).join(', '))}" required><datalist id="cat-list">${cats.map(x => `<option value="${esc(x)}">`).join('')}</datalist><div class="form-text">${t('categoriesHelp')}</div></div><div id="cat-tr"><div class="form-label mb-1">${t('newCategoryNames')}</div>${AM.catTrFields(c.categories || [], 'in-form')}</div></section>
    <section class="panel mb-3"><h2 class="h5">${t('whereWhen')}</h2>
      <div>${AM.field(t('courseLocation'), 'location', c.location || '', 'text', true)}</div>
      <div class="pair">${AM.field(t('startTime'), 'startTime', c.startTime || '10:00', 'time', true)}${AM.field(t('duration'), 'duration', c.duration || 60, 'number', true, 'min="5" max="600" step="5"')}</div>
      <fieldset class="date-editor"><legend>${t('courseDates')} <span class="req">*</span></legend><div id="date-fields">${dates.map(d => dateRow(d, !old || !(old.dates || []).includes(d))).join('')}</div>
        <div class="d-flex flex-wrap gap-2 align-items-center"><button type="button" class="btn btn-outline-secondary btn-sm" id="add-date">${ic('plus')} ${t('addDate')}</button><span class="muted small ms-2">${t('repeatWeekly')}</span><input class="form-control form-control-sm" id="repeat-n" type="number" min="1" max="12" value="4" style="width:4.5rem" aria-label="${esc(t('repeatWeeks'))}"><button type="button" class="btn btn-outline-secondary btn-sm" id="repeat-btn">${t('addWeeks')}</button></div></fieldset>
      <label class="form-check"><input class="form-check-input" type="checkbox" name="accessible" ${c.accessible ? 'checked' : ''}><span class="form-check-label">${ic('accessible')} ${t('accessibleLabel')}</span></label></section>
    <section class="panel mb-3"><h2 class="h5">${t('priceAndPlaces')}</h2><div class="pair">${AM.field(t('price') + ' (CHF)', 'price', c.price ?? 0, 'number', true, 'min="0" step="0.05"')}${AM.sel(t('priceType'), 'priceType', [['person', t('perPerson')], ['lump', t('lumpSum')]], c.priceType || 'person')}</div>
      ${AM.field(t('capacity'), 'capacity', c.capacity || 12, 'number', true, 'min="1" step="1"')}${AM.sel(t('visibility'), 'status', [['published', t('published')], ['draft', t('draft')]], c.status || 'published')}<div class="form-text">${t('visibilityHelp')}</div></section>
    <section class="panel mb-3"><h2 class="h5">${t('images')}</h2><p class="muted small">${t('imagesHelp')}</p><div id="img-area">${imagesHtml()}</div>
      <label class="btn btn-outline-secondary mb-0">${ic('upload')} ${t('uploadImages')}<input id="img-input" type="file" accept="image/*" multiple hidden></label></section>
    <div class="d-flex gap-2 sticky-actions"><button class="btn btn-primary" type="submit">${t('save')}</button><a class="btn btn-outline-secondary" href="#/manage">${t('cancel')}</a></div></form>`;
}
function formMount({ id }) {
  const f = $('#course-form'), df = $('#date-fields');
  const lastDate = () => { const v = $$('[name=dates]', f).map(x => x.value).filter(Boolean).sort(); return v[v.length - 1] || AM.today(); };
  $('#add-date').onclick = () => { const d = AM.addDays(7, AM.parseYmd(lastDate())); df.insertAdjacentHTML('beforeend', dateRow(d, true)); };
  $('#repeat-btn').onclick = () => { const n = Math.min(12, Math.max(1, +$('#repeat-n').value || 1)); let d = lastDate(); for (let i = 0; i < n; i++) { d = AM.addDays(7, AM.parseYmd(d)); df.insertAdjacentHTML('beforeend', dateRow(d, true)); } };
  df.onclick = e => { const r = e.target.closest('.remove-date'); if (r && $$('.date-input-row', df).length > 1) r.closest('.date-input-row').remove(); };
  $('#img-input').onchange = async e => {
    const files = [...e.target.files]; let skipped = 0;
    for (const file of files) {
      if (formImages.length >= AM.MAX_IMAGES) { skipped++; continue; }
      try { formImages.push(await AM.readImage(file)); } catch (err) { AM.notify(err.message, 'error'); }
    }
    if (skipped) AM.notify(t('imageMax', { n: AM.MAX_IMAGES }), 'error');
    $('#img-area').innerHTML = imagesHtml(); e.target.value = '';
  };
  $('#img-area').onclick = e => {
    const rm = e.target.closest('.img-remove'), mk = e.target.closest('.make-cover');
    if (rm) formImages.splice(+rm.dataset.i, 1);
    else if (mk) { const [x] = formImages.splice(+mk.dataset.i, 1); formImages.unshift(x); } else return;
    $('#img-area').innerHTML = imagesHtml();
  };
  const catIn = $('#f-categories'), catBox = $('#cat-tr');
  const refreshCat = () => { const over = AM.collectCatTr(catBox), cats = AM.splitList(catIn.value); catBox.innerHTML = cats.length ? `<div class="form-label mb-1">${t('newCategoryNames')}</div>${AM.catTrFields(cats, 'in-form', over)}` : ''; };
  catIn.addEventListener('change', refreshCat); catIn.addEventListener('blur', refreshCat);
  refreshCat();
  f.onsubmit = e => { e.preventDefault(); saveCourse(f, id); };
}
function saveCourse(f, id) {
  const d = new FormData(f), old = state.courses.find(c => c.id === id);
  const dates = AM.uniq(d.getAll('dates').filter(Boolean)).sort(), err = m => AM.notify(m, 'error');
  const tr = AM.readI18n(d, ['title', 'description', 'venue'], ['title', 'description']);
  if (!tr) return err(t('translationNeeded'));
  const { title, description } = tr.base, categories = AM.splitList(d.get('categories')), location = d.get('location').trim();
  const price = +d.get('price'), capacity = Math.round(+d.get('capacity')), duration = Math.round(+d.get('duration')), startTime = d.get('startTime');
  if (!title || !description || !location || !categories.length) return err(t('fillRequired'));
  if (!(price >= 0)) return err(t('priceInvalid'));
  if (!(capacity >= 1)) return err(t('capacityInvalid'));
  if (!AM.isTime(startTime) || !(duration >= 5)) return err(t('timeInvalid'));
  if (!dates.length || !dates.every(AM.isDateStr)) return err(t('dateRequired'));
  const oldDates = old ? old.dates : [];
  if (dates.some(x => !oldDates.includes(x) && x < AM.today())) return err(t('datePast'));
  if (old) {
    const blocked = oldDates.filter(x => !dates.includes(x) && x >= AM.today() && AM.bookedCount(old.id, x) > 0);
    if (blocked.length) return err(t('dateHasBookings', { dates: blocked.map(x => AM.fmtDate(x)).join(', ') }));
    const over = dates.filter(x => x >= AM.today() && AM.bookedCount(old.id, x) > capacity);
    if (over.length) return err(t('capacityBelowBooked', { dates: over.map(x => AM.fmtDate(x)).join(', ') }));
  }
  const item = { title, description, categories, location, venue: tr.base.venue, i18n: tr.i18n, baseLang: tr.baseLang, price, priceType: d.get('priceType') === 'lump' ? 'lump' : 'person', capacity, startTime, duration, accessible: !!d.get('accessible'), status: d.get('status') === 'draft' ? 'draft' : 'published', dates, images: [...formImages] };
  if (old) Object.assign(old, item); else state.courses.push({ id: AM.uid(), owner: AM.current().id, created: Date.now(), ...item });
  AM.readCatTr($('#cat-tr'));
  if (!AM.save()) return;
  AM.notify(t('courseSaved')); AM.go('manage');
}
AM.views['new-course'] = { role: 'provider', title: () => t('createCourse'), html: () => formHtml({ id: '' }), mount: () => formMount({ id: '' }) };
AM.views.edit = { role: 'provider', owns: true, title: () => t('editCourse'), html: formHtml, mount: formMount };

/* ---- attendees ---- */
let attDate = '';
function attendeeRows(c, date) {
  return AM.courseBookings(c.id).filter(b => b.dates.includes(date)).flatMap(b => b.attendees.map((name, i) => ({ name, b, booker: AM.bookerOf(b), first: i === 0 })));
}
function attHtml({ id }) {
  const c = AM.courseById(id);
  if (!c || !AM.isOwner(c)) return AM.pageHead(t('participantsView')) + AM.empty(t('notFound'), 'users', `<a class="btn btn-primary btn-sm" href="#/manage">${t('manage')}</a>`);
  const dates = [...c.dates].sort(); if (!dates.includes(attDate)) attDate = AM.nextDate(c) || dates[dates.length - 1];
  const rows = attendeeRows(c, attDate);
  return `<div id="att-page" data-id="${esc(c.id)}"><div class="crumbs"><a href="#/manage">${t('manage')}</a>${ic('right')}<a href="#/course/${esc(c.id)}">${esc(AM.tx(c, 'title'))}</a>${ic('right')}<span>${t('participantsView')}</span></div>
  ${AM.pageHead(t('participantsView'), AM.tx(c, 'title'), `<button class="btn btn-outline-secondary d-print-none" data-act="att-csv" data-id="${esc(c.id)}">${ic('download')} CSV</button> <button class="btn btn-outline-secondary d-print-none" data-act="print">${ic('print')} ${t('print')}</button>`)}
  <div class="nav-pills nav d-print-none" role="tablist">${dates.map(d => `<button type="button" class="nav-link ${d === attDate ? 'active' : ''}" role="tab" aria-selected="${d === attDate}" data-att="${d}">${esc(AM.fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }))} <span class="count-pill static">${AM.bookedCount(c.id, d)}</span></button>`).join('')}</div>
  <h2 class="h5">${esc(AM.fmtLong(attDate))} · ${esc(AM.timeRange(c))}</h2><p class="muted">${t('placesBooked', { b: AM.bookedCount(c.id, attDate), c: c.capacity })}</p>
  ${rows.length ? `<div class="table-responsive"><table class="table"><thead><tr><th>#</th><th>${t('name')}</th><th>${t('bookedBy')}</th><th>${t('phone')}</th><th>${t('reference')}</th><th>${t('noteToProvider')}</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td class="num">${i + 1}</td><td><strong>${esc(r.name)}</strong></td><td>${esc(r.booker?.name || '—')}${r.booker?.guest ? ` <span class="badge text-bg-secondary">${t('guest')}</span>` : ''}<div class="small muted">${esc(r.booker?.email || '')}</div></td><td>${esc(r.b.phone || r.booker?.phone || '—')}</td><td class="num"><a href="#/booking/${esc(r.b.id)}">${esc(r.b.ref)}</a></td><td>${r.first ? esc(r.b.note || '') : ''}</td></tr>`).join('')}</tbody></table></div>` : AM.empty(t('noAttendees'), 'users')}</div>`;
}
function attMount() {
  const pg = $('#att-page'); if (!pg) return;
  pg.addEventListener('click', e => { const b = e.target.closest('[data-att]'); if (b) { attDate = b.dataset.att; AM.render(true); } });
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act="att-csv"]'); if (!a) return;
  const c = AM.courseById(a.dataset.id); if (!c) return;
  const rows = [[t('date'), t('name'), t('bookedBy'), t('email'), t('phone'), t('reference'), t('noteToProvider')]];
  [...c.dates].sort().forEach(d => attendeeRows(c, d).forEach(r => rows.push([d, r.name, r.booker?.name || '', r.booker?.email || '', r.b.phone || r.booker?.phone || '', r.b.ref, r.first ? r.b.note : ''])));
  AM.download(`attendees-${c.title.replace(/[^\w]+/g, '-')}.csv`, 'text/csv', AM.csv(rows));
});
AM.views.attendees = { role: 'provider', title: () => t('participantsView'), html: attHtml, mount: attMount };
})();
