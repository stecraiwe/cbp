/* ActiveMatch – bookings (list + calendar), booking detail */
(() => {
'use strict';
const AM = window.AM, { $, $$, esc, t, tn, ic } = AM, state = AM.state;

const PAGE = 6;
const DEF = { q: '', status: 'all', time: 'all', course: '', from: '', to: '', sort: 'next' };
let B = { ...DEF }, view = 'list', page = 1, seenBefore = 0;
const now = new Date();
let cal = { y: now.getFullYear(), m: now.getMonth() }, selDay = AM.today();

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const isProvider = () => AM.current()?.role === 'provider';
const mine = () => { const u = AM.current(); return state.bookings.filter(b => isProvider() ? b.owner === u.id : b.user === u.id); };
const bookerOf = b => AM.bookerOf(b);

function filtered() {
  const tk = norm(B.q).split(/\s+/).filter(Boolean);
  const list = mine().filter(b => {
    const booker = bookerOf(b), hay = norm(`${AM.bookingTitle(b)} ${b.title} ${b.ref} ${b.attendees.join(' ')} ${b.location} ${AM.providerName(b.owner)} ${booker?.name || ''} ${booker?.email || ''}`);
    if (!tk.every(w => hay.includes(w))) return false;
    if (B.status !== 'all' && b.status !== B.status) return false;
    if (B.time === 'upcoming' && AM.bookingIsPast(b)) return false;
    if (B.time === 'past' && !AM.bookingIsPast(b)) return false;
    if (B.course && b.courseId !== B.course) return false;
    if ((B.from || B.to) && !b.dates.some(d => (!B.from || d >= B.from) && (!B.to || d <= B.to))) return false;
    return true;
  });
  const key = b => AM.bookingIsPast(b) ? [1, -AM.parseYmd(AM.bookingNext(b)).getTime()] : [0, AM.parseYmd(AM.bookingNext(b)).getTime()];
  const cmp = {
    next: (a, b) => { const x = key(a), y = key(b); return (x[0] - y[0]) || (x[1] - y[1]); },
    newest: (a, b) => b.created - a.created,
    title: (a, b) => AM.bookingTitle(a).localeCompare(AM.bookingTitle(b), state.lang),
    total: (a, b) => (isProvider() ? AM.received(b) - AM.received(a) : b.total - a.total)
  }[B.sort] || (() => 0);
  return list.sort(cmp);
}
const activeCount = () => ['q', 'course', 'from', 'to'].filter(k => B[k]).length + (B.status !== 'all') + (B.time !== 'all');

/* ---- list ---- */
function card(b) {
  const p = isProvider(), booker = bookerOf(b), isNew = p && b.status === 'confirmed' && b.created > seenBefore;
  return `<article class="panel booking-card ${b.status === 'cancelled' ? 'is-cancelled' : ''}">
    <div class="booking-main">
      <div class="d-flex flex-wrap gap-2 align-items-center mb-1"><h3 class="mb-0"><a href="#/booking/${esc(b.id)}">${esc(AM.bookingTitle(b))}</a></h3><span class="badge ${b.status === 'confirmed' ? 'text-bg-success' : 'text-bg-danger'}">${t(b.status)}</span>${AM.bookingIsPast(b) && b.status === 'confirmed' ? `<span class="badge text-bg-secondary">${t('past')}</span>` : ''}${isNew ? `<span class="badge text-bg-primary">${t('new')}</span>` : ''}</div>
      <div class="datechips mb-2">${b.dates.map(d => `<span class="datechip ${d < AM.today() ? 'full' : ''}">${esc(AM.fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }))}${b.startTime ? ' · ' + esc(b.startTime) : ''}</span>`).join('')}</div>
      <div class="meta">${ic('pin')}<span>${esc(b.location)}</span><span class="more">${esc(b.ref)}</span></div>
      <div class="meta">${ic('users')}<span>${esc(b.attendees.join(', '))}</span></div>
      ${p ? `<div class="meta">${ic('user')}<span>${t('bookedBy')}: ${esc(booker?.name || '—')}${booker?.guest ? ` (${t('guest')})` : ''}${booker?.email ? ` (<a href="mailto:${esc(booker.email)}">${esc(booker.email)}</a>)` : ''}</span></div>` : `<div class="meta">${ic('home')}<a href="#/provider/${esc(b.owner)}">${esc(AM.providerName(b.owner))}</a></div>`}
    </div>
    <div class="booking-side"><strong class="num">${esc(AM.money(p ? AM.received(b) : b.total))}</strong>${b.fee > 0 && !p ? `<small class="muted">${t('feeIncluded', { pct: Math.round((b.feeRate || AM.FEE_RATE) * 100) })}</small>` : ''}
      <div class="d-flex flex-wrap gap-2 justify-content-end"><a class="btn btn-sm btn-outline-secondary" href="#/booking/${esc(b.id)}">${t('details')}</a>
      ${b.status === 'confirmed' ? `<button type="button" class="btn btn-sm btn-outline-secondary" data-act="ics" data-id="${esc(b.id)}" title="${esc(t('addToCalendar'))}">${ic('calendar')}<span class="d-none d-sm-inline">.ics</span></button>` : ''}
      ${AM.canCancel(b) ? `<button type="button" class="btn btn-sm btn-outline-danger" data-act="cancel" data-id="${esc(b.id)}">${t('cancelBooking')}</button>` : ''}</div></div></article>`;
}
function listHtml(items) {
  if (!items.length) return AM.empty(mine().length ? t('noBookingsFiltered') : t('noBookings'), 'calendar', mine().length ? `<button type="button" class="btn btn-outline-secondary btn-sm" data-clear="all">${t('reset')}</button>` : (isProvider() ? '' : `<a class="btn btn-primary btn-sm" href="#/search">${t('findCourses')}</a>`));
  page = AM.clampPage(page, items.length, PAGE);
  return `<div class="stack-list">${AM.slice(items, page, PAGE).map(card).join('')}</div>${AM.pagination('b', page, items.length, PAGE)}`;
}

/* ---- calendar ---- */
function calendarHtml(items) {
  const { y, m } = cal, first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), tod = AM.today();
  const ev = {}; items.forEach(b => b.dates.forEach(d => { (ev[d] = ev[d] || []).push(b); }));
  const label = new Date(y, m, 1).toLocaleDateString(AM.locale(), { month: 'long', year: 'numeric' });
  const wd = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(AM.locale(), { weekday: 'short' }));
  const key = i => `${y}-${String(m + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
  const monthCount = Object.keys(ev).filter(d => d.startsWith(key(1).slice(0, 7))).reduce((n, d) => n + ev[d].length, 0);
  const cells = Array.from({ length: first }, () => '<span class="bcal-blank"></span>').join('') + Array.from({ length: days }, (_, i) => {
    const d = key(i + 1), list = ev[d] || [], act = list.filter(b => b.status === 'confirmed');
    return `<button type="button" class="bcal-day ${d === tod ? 'today' : ''} ${d === selDay ? 'sel' : ''} ${list.length ? 'has' : ''}" data-day="${d}" aria-label="${esc(AM.fmtLong(d))}${list.length ? ', ' + tn('nBookings', list.length) : ''}" aria-pressed="${d === selDay}"><span class="n">${i + 1}</span>
      <span class="evs">${list.slice(0, 2).map(b => `<span class="bcal-ev ${b.status}">${esc(b.startTime || '')} ${esc(AM.bookingTitle(b))}</span>`).join('')}${list.length > 2 ? `<span class="bcal-more">+${list.length - 2}</span>` : ''}</span>
      ${list.length ? `<span class="dots" aria-hidden="true">${list.slice(0, 3).map(b => `<i class="${b.status}"></i>`).join('')}</span>` : ''}</button>`;
  }).join('');
  const dayList = ev[selDay] || [];
  return `<div class="bcal-head"><button type="button" class="btn btn-outline-secondary btn-sm" data-month="-1" aria-label="${esc(t('previous'))}">${ic('left')}</button><strong class="bcal-title">${esc(label)}</strong><button type="button" class="btn btn-outline-secondary btn-sm" data-month="1" aria-label="${esc(t('next'))}">${ic('right')}</button><button type="button" class="btn btn-outline-secondary btn-sm ms-auto" data-month="today">${t('today')}</button></div>
  <div class="bcal" role="group" aria-label="${esc(label)}">${wd.map(x => `<b class="bcal-wd">${esc(x)}</b>`).join('')}${cells}</div>
  ${monthCount ? '' : `<p class="muted text-center mt-3 mb-0">${t('noBookingsMonth')}</p>`}
  <section class="panel bcal-agenda mt-3"><h3 class="h6">${esc(AM.fmtLong(selDay))}</h3>${dayList.length ? dayList.map(b => `<a class="agenda-item ${b.status}" href="#/booking/${esc(b.id)}"><span class="num">${esc(b.startTime || '')}</span><span class="agenda-title">${esc(AM.bookingTitle(b))}</span><span class="muted small">${esc(b.location)} · ${tn('nPeople', b.attendees.length)}${b.status === 'cancelled' ? ' · ' + t('cancelled') : ''}</span></a>`).join('') : `<p class="muted mb-0">${t('noBookingsDay')}</p>`}</section>`;
}

/* ---- page ---- */
let lastUid = '';
function html() {
  const u = AM.current(), p = isProvider();
  if (lastUid !== u.id) { lastUid = u.id; B = { ...DEF }; view = 'list'; page = 1; }
  const seg = (v, icon, label) => `<button type="button" class="btn btn-outline-secondary ${view === v ? 'active' : ''}" data-view="${v}" aria-pressed="${view === v}">${ic(icon)}<span>${label}</span></button>`;
  const courses = p ? [['', t('allCourses')], ...state.courses.filter(c => c.owner === u.id).map(c => [c.id, AM.tx(c, 'title')])] : null;
  const mineAll = state.bookings.filter(b => b.owner === u.id && b.status === 'confirmed');
  const summary = p ? `<p class="result-summary">${t('bookingsSummary', { b: mineAll.length, p: mineAll.reduce((n, b) => n + b.attendees.length * b.dates.length, 0) })}</p><details class="figures-help"><summary>${ic('chart')} ${t('figuresHelpTitle')}</summary><p>${t('figuresHelp')}</p></details>` : '';
  const inner = `<div class="filters-grid">
    ${AM.fSel(t('status'), 'status', [['all', t('all')], ['confirmed', t('confirmed')], ['cancelled', t('cancelled')]], B.status)}
    ${AM.fSel(t('when'), 'time', [['all', t('all')], ['upcoming', t('upcoming')], ['past', t('past')]], B.time)}
    ${p ? AM.fSel(t('course'), 'course', courses, B.course) : ''}
    ${AM.fSel(t('sort'), 'sort', [['next', t('sortNextDate')], ['newest', t('newestBooked')], ['title', t('titleAsc')], ['total', t('sortTotal')]], B.sort)}
    ${AM.fIn(t('dateFrom'), 'from', B.from, 'date')}${AM.fIn(t('dateTo'), 'to', B.to, 'date')}
    <div class="fgroup d-flex align-items-end"><button type="button" class="btn btn-outline-secondary w-100" data-clear="all">${t('reset')}</button></div></div>`;
  return `<div id="bookings-page">${AM.pageHead(t('bookings'), p ? t('bookingsProviderIntro') : t('bookingsIntro'), `<button type="button" class="btn btn-outline-secondary" data-act="ics-all">${ic('download')} ${t('exportCalendar')}</button>${p ? ` <button type="button" class="btn btn-outline-secondary" data-act="csv-bookings">${ic('download')} CSV</button>` : ''}`)}
  ${summary}
  <div class="toolbar-row"><div class="searchbar"><div class="field-wrap">${ic('search')}<input class="form-control" id="bq" data-f="q" type="search" autocomplete="off" placeholder="${esc(t('searchBookings'))}" aria-label="${esc(t('searchBookings'))}" value="${esc(B.q)}"></div></div>
    <div class="seg" role="group" aria-label="${esc(t('view'))}">${seg('list', 'list', t('list'))}${seg('calendar', 'calendar', t('calendar'))}</div></div>
  ${AM.filterPanel('bfilters', inner, activeCount(), 'mb-3')}
  <div class="toolbar"><span class="result-count" id="bcount"></span></div><div id="bview"></div></div>`;
}
function renderView() {
  if (!$('#bview')) return;
  const items = filtered();
  $('#bcount').textContent = tn('nBookings', items.length);
  $('#bview').innerHTML = view === 'calendar' ? calendarHtml(items) : listHtml(items);
  const pill = $('#bookings-page .count-pill'); if (pill) { pill.textContent = activeCount(); pill.hidden = !activeCount(); }
  $$('#bookings-page [data-view]').forEach(b => { const on = b.dataset.view === view; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
}
function mount() {
  const pg = $('#bookings-page'), u = AM.current();
  seenBefore = u.bookingsSeenAt || 0;
  const read = () => { B = { ...DEF, ...AM.readFilters(pg) }; page = 1; renderView(); };
  const lazy = AM.debounce(read, 180);
  pg.addEventListener('input', e => { if (e.target.matches('[data-f]') && e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') lazy(); });
  pg.addEventListener('change', e => { if (e.target.matches('[data-f]') && (e.target.tagName === 'SELECT' || e.target.type === 'checkbox')) read(); });
  pg.addEventListener('click', e => {
    const v = e.target.closest('[data-view]'); if (v) { view = v.dataset.view; renderView(); return; }
    if (e.target.closest('[data-clear]')) { B = { ...DEF }; $$('[data-f]', pg).forEach(el => { el.value = B[el.dataset.f] ?? ''; }); page = 1; renderView(); return; }
    const pgb = e.target.closest('[data-pg]'); if (pgb) { page = +pgb.dataset.page; renderView(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const mo = e.target.closest('[data-month]');
    if (mo) { const k = mo.dataset.month; if (k === 'today') { const n = new Date(); cal = { y: n.getFullYear(), m: n.getMonth() }; selDay = AM.today(); } else { const d = new Date(cal.y, cal.m + +k, 1); cal = { y: d.getFullYear(), m: d.getMonth() }; selDay = ''; } renderView(); return; }
    const day = e.target.closest('[data-day]'); if (day) { selDay = day.dataset.day; renderView(); const ag = $('.bcal-agenda'); if (ag && window.innerWidth < 768) ag.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  });
  renderView();
  u.bookingsSeenAt = Date.now(); AM.save(); AM.refreshNav && AM.refreshNav();
}
AM.views.bookings = { auth: true, title: () => t('bookings'), html, mount };

/* ---- actions ---- */
function cancelBooking(id) {
  const b = state.bookings.find(x => x.id === id), u = AM.current(); if (!b || !AM.canCancel(b)) return;
  const allowed = (u && (b.user === u.id || b.owner === u.id)) || (!u && b.guest && !b.user);
  if (!allowed) return;
  if (!confirm(t('confirmCancel'))) return;
  b.status = 'cancelled'; b.cancelledAt = Date.now(); b.cancelledBy = u && b.owner === u.id && b.user !== u.id ? 'provider' : 'user';
  AM.save(); AM.notify(t('bookingCancelled')); AM.render(true);
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  if (act === 'cancel') cancelBooking(a.dataset.id);
  if (act === 'ics') { const b = state.bookings.find(x => x.id === a.dataset.id); if (b) AM.download(`${b.ref}.ics`, 'text/calendar', AM.icsFor([b])); }
  if (act === 'ics-all') { const l = mine().filter(b => b.status === 'confirmed' && b.dates.some(d => d >= AM.today())); if (!l.length) return AM.notify(t('nothingToExport'), 'error'); AM.download('activematch-bookings.ics', 'text/calendar', AM.icsFor(l, true)); }
  if (act === 'csv-bookings') {
    const rows = [[t('reference'), t('course'), t('date'), t('status'), t('name'), t('email'), t('phone'), t('bookingPeople'), t('total'), t('payment')]];
    mine().forEach(b => { const u = bookerOf(b); b.dates.forEach(d => rows.push([b.ref, b.title, d, t(b.status), u?.name || '', u?.email || '', b.phone || u?.phone || '', b.attendees.join('; '), AM.received(b), AM.payLabel(b)])); });
    AM.download('activematch-bookings.csv', 'text/csv', AM.csv(rows));
  }
  if (act === 'print') window.print();
});

/* ---- booking detail / confirmation ---- */
function detailHtml({ id }) {
  const b = state.bookings.find(x => x.id === id), u = AM.current();
  const mayView = b && ((u && (b.user === u.id || b.owner === u.id)) || (!u && b.guest && !b.user));
  if (!mayView) return AM.pageHead(t('bookings')) + AM.empty(t('notFound'), 'calendar', `<a class="btn btn-primary btn-sm" href="#/bookings">${t('backToBookings')}</a>`);
  const c = AM.courseById(b.courseId), p = AM.userById(b.owner), booker = AM.bookerOf(b), prov = !!u && u.id === b.owner;
  const perLine = c ? (c.priceType === 'lump' ? `${AM.money(c.price)} × ${tn('nDates', b.dates.length)}` : `${AM.money(c.price)} × ${tn('nPeople', b.attendees.length)} × ${tn('nDates', b.dates.length)}`) : '';
  const row = (k, v) => `<div class="kv"><dt>${k}</dt><dd>${v}</dd></div>`;
  const fresh = Date.now() - b.created < 120000 && b.status === 'confirmed' && !prov;
  return `<div class="crumbs"><a href="#/bookings">${t('bookings')}</a>${ic('right')}<span>${esc(b.ref)}</span></div>
  <div class="alert alert-warning" role="note">${t('demoBookingDetail')}</div>
  ${b.guest && !b.user && !prov ? `<div class="alert alert-info d-print-none">${t('guestBookingNote')}</div>` : ''}
  ${fresh ? `<div class="alert alert-success d-flex gap-2 align-items-center">${ic('check')} <div><strong>${t('bookingConfirmedTitle')}</strong> ${t('bookingConfirmedText')}</div></div>` : ''}
  <div class="page-head"><div><h1>${esc(AM.bookingTitle(b))}</h1><p><span class="badge ${b.status === 'confirmed' ? 'text-bg-success' : 'text-bg-danger'}">${t(b.status)}</span> · ${t('reference')} <strong class="num">${esc(b.ref)}</strong></p></div>
  <div class="head-actions d-print-none">${b.status === 'confirmed' ? `<button class="btn btn-outline-secondary" data-act="ics" data-id="${esc(b.id)}">${ic('calendar')} ${t('addToCalendar')}</button>` : ''}<button class="btn btn-outline-secondary" data-act="print">${ic('print')} ${t('print')}</button>${AM.canCancel(b) ? `<button class="btn btn-outline-danger" data-act="cancel" data-id="${esc(b.id)}">${t('cancelBooking')}</button>` : ''}</div></div>
  <div class="detail"><div><section class="panel"><dl class="kvlist">
    ${row(t('course'), c ? `<a href="#/course/${esc(c.id)}">${esc(AM.bookingTitle(b))}</a>` : esc(b.title) + ` <span class="muted">(${t('courseRemoved')})</span>`)}
    ${row(t('provider'), `<a href="#/provider/${esc(b.owner)}">${esc(p?.name || '—')}</a>`)}
    ${row(t('bookingDate'), b.dates.map(d => `<div>${esc(AM.fmtLong(d))}${b.startTime ? ` · ${esc(b.startTime)}–${esc(AM.endTime(b.startTime, b.duration))}` : ''}</div>`).join(''))}
    ${row(t('location'), `${esc(b.location)}${b.venue ? '<br>' + esc(b.venue) : ''}`)}
    ${b.guest ? row(t('guest'), `${esc(b.guest.name)}${b.guest.email ? '<br>' + esc(b.guest.email) : ''}`) : ''}
    ${row(t('bookingPeople'), b.attendees.map(n => `<span class="person">${ic('user')}${esc(n)}</span>`).join(' '))}
    ${b.phone ? row(t('phone'), esc(b.phone)) : ''}${b.note ? row(t('noteToProvider'), `<span class="pre-line">${esc(b.note)}</span>`) : ''}
    ${row(t('bookedOn'), esc(new Date(b.created).toLocaleString(AM.locale(), { dateStyle: 'medium', timeStyle: 'short' })))}
    ${b.status === 'cancelled' && b.cancelledAt ? row(t('cancelledOn'), esc(new Date(b.cancelledAt).toLocaleString(AM.locale(), { dateStyle: 'medium', timeStyle: 'short' })) + ` (${b.cancelledBy === 'provider' ? t('byProvider') : t('byParticipant')})`) : ''}
  </dl></section></div>
  <aside><div class="summary"><h2 class="h5 mb-3">${prov ? t('statRevenue') : t('payment')}</h2>${perLine ? `<div class="d-flex justify-content-between small muted mb-1"><span>${esc(perLine)}</span></div>` : ''}${b.fee > 0 ? (prov ? `<div class="d-flex justify-content-between mb-1"><span>${t('basePrice')}</span><strong>${esc(AM.money(AM.received(b)))}</strong></div><p class="small muted">${t('youReceive')}</p>` : `<div class="d-flex justify-content-between mb-1"><span>${t('basePrice')}</span><span>${esc(AM.money(b.base))}</span></div><div class="d-flex justify-content-between mb-2"><span>${t('bookingFee', { pct: Math.round((b.feeRate || AM.FEE_RATE) * 100) })}</span><span>${esc(AM.money(b.fee))}</span></div>`) : ''}<div class="d-flex justify-content-between align-items-baseline"><span>${b.fee > 0 && !prov ? t('totalInclFee') : t('total')}</span><span class="price-big">${esc(AM.money(prov ? AM.received(b) : b.total))}</span></div>${prov ? '' : `<div class="paystate ${b.payment === 'paid' ? 'ok' : ''}"><strong>${esc(AM.payLabel(b))}</strong>${b.payment === 'open' && !prov && b.status === 'confirmed' ? `<a class="btn btn-primary btn-sm mt-2 w-100" href="#/pay/${esc(b.id)}">${t('payCompleteBtn')}</a>` : ''}</div>`}<p class="policy">${t('payAtProvider')} <a href="#/costs">${t('costsLink')}</a></p>
  ${prov ? `<hr><h3 class="h6">${t('bookedBy')}</h3><p class="mb-0">${esc(booker?.name || '—')}${booker?.company ? `<br>${esc(booker.company)}` : ''}<br>${booker?.email ? `<a href="mailto:${esc(booker.email)}">${esc(booker.email)}</a><br>` : ''}${b.phone ? `<a href="tel:${esc(b.phone.replace(/[^\d+]/g, ''))}">${esc(b.phone)}</a><br>` : ''}${esc(booker?.address || '')}</p>`
    : `<hr><a class="btn btn-outline-secondary w-100" href="mailto:${esc(p?.contactEmail || p?.email || '')}?subject=${encodeURIComponent(b.ref + ' – ' + AM.bookingTitle(b))}">${ic('mail')} ${t('contactProvider')}</a>${p?.phone ? `<a class="btn btn-outline-secondary w-100 mt-2" href="tel:${esc(p.phone.replace(/[^\d+]/g, ''))}">${ic('phone')} ${t('callProvider', { phone: esc(p.phone) })}</a>` : ''}`}</div></aside></div>`;
}
/* ---- dummy online payment (prototype: nothing is charged, skipping is always possible) ---- */
function payHtml({ id }) {
  const b = state.bookings.find(x => x.id === id), u = AM.current();
  const mayPay = b && ((u && b.user === u.id) || (!u && b.guest && !b.user));
  if (!mayPay || b.payment !== 'open' || b.status !== 'confirmed') return AM.pageHead(t('payNowTitle')) + AM.empty(t('payBookingNeeded'), 'check', `<a class="btn btn-primary btn-sm" href="#/${b ? 'booking/' + esc(b.id) : AM.home()}">${t('bookings')}</a>`);
  const guest = !b.user;
  return `<div id="pay-page" class="mw-52">${AM.pageHead(t('payNowTitle'), `${AM.bookingTitle(b)} · ${b.ref}`)}
  <div class="alert alert-info" role="note">${t('payDemoNote')}</div>
  <section class="panel"><div class="d-flex justify-content-between align-items-baseline mb-3"><span>${t('total')}</span><span class="price-big">${esc(AM.money(b.total))}</span></div>${b.fee > 0 ? `<p class="small muted">${t('basePrice')} ${esc(AM.money(b.base))} + ${t('bookingFee', { pct: Math.round((b.feeRate || AM.FEE_RATE) * 100) })} ${esc(AM.money(b.fee))}</p>` : ''}
    <form id="pay-form" novalidate>
      <div class="mb-3"><label class="form-label" for="f-card">${t('payCard')}</label><input class="form-control" id="f-card" inputmode="numeric" autocomplete="off" placeholder="0000 0000 0000 0000"></div>
      <div class="pair mb-3"><div><label class="form-label" for="f-exp">${t('payExpiry')}</label><input class="form-control" id="f-exp" placeholder="MM/YY" autocomplete="off"></div><div><label class="form-label" for="f-cvc">${t('payCvc')}</label><input class="form-control" id="f-cvc" inputmode="numeric" autocomplete="off" placeholder="123"></div></div>
      <button class="btn btn-primary w-100 mb-2" type="submit">${t('payNowBtn', { n: esc(Number(b.total).toFixed(2)) })}</button>
      <button class="btn btn-outline-secondary w-100" type="button" data-act="pay-skip">${t(guest ? 'paySkipGuest' : 'paySkip')}</button>
    </form></section></div>`;
}
function payMount({ id }) {
  const b = state.bookings.find(x => x.id === id); if (!b) return;
  const done = (status, msg) => { b.payment = status; AM.save(); AM.notify(msg); AM.go(`booking/${b.id}`); };
  const f = $('#pay-form'); if (!f) return;
  f.onsubmit = e => { e.preventDefault(); done('paid', t('payDone')); };
  $('[data-act=pay-skip]', f).onclick = () => done(b.user ? 'invoice' : 'site', t('paySkipped'));
}
AM.views.pay = { public: true, title: () => t('payNowTitle'), html: payHtml, mount: payMount };
AM.views.booking = { public: true, title: a => { const b = state.bookings.find(x => x.id === a.id); return b ? b.ref : t('bookings'); }, html: detailHtml, };
})();
