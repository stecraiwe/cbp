/* ActiveMatch – course detail page, booking form, reviews */
(() => {
'use strict';
const AM = window.AM, { $, $$, esc, t, tn, ic } = AM, state = AM.state;

function sessionsTable(c) {
  const dates = [...(c.dates || [])].sort();
  return `<div class="table-responsive"><table class="table dates-table align-middle"><thead><tr><th>${t('date')}</th><th>${t('time')}</th><th>${t('places')}</th></tr></thead><tbody>${dates.map(d => {
    const past = d < AM.today(), free = AM.freeSpots(c, d), cap = +c.capacity || 0, booked = AM.bookedCount(c.id, d), pct = cap ? Math.round(booked / cap * 100) : 0;
    return `<tr class="${past ? 'past' : ''}"><td>${esc(AM.fmtLong(d))}</td><td class="num">${esc(AM.timeRange(c) || '—')}</td><td class="booked-cell">${past ? `<span class="badge text-bg-secondary">${t('past')}</span>` : `<span class="${free === 0 ? 'avail full' : free <= 3 ? 'avail low' : 'avail'}">${free === 0 ? t('fullyBooked') : AM.placesLeftText(c, d)}</span><progress class="meter ${free === 0 ? 'full' : free <= 3 ? 'low' : ''}" max="100" value="${pct}" aria-hidden="true"></progress>`}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

function reviewsBlock(c) {
  const list = [...AM.reviewsFor(c.id)].sort((a, b) => b.created - a.created), u = AM.current(), r = AM.ratingOf(c.id);
  const mine = u && list.find(x => x.user === u.id);
  const form = AM.canReview(c) ? `<form id="review-form" class="panel mb-3" data-course="${esc(c.id)}"><h3 class="h6">${mine ? t('editYourReview') : t('writeReview')}</h3>
      <div class="mb-2"><label class="form-label" for="f-rating">${t('rating')}</label><select class="form-select mw-26" id="f-rating" name="rating">${[5, 4, 3, 2, 1].map(n => `<option value="${n}" ${mine?.rating === n ? 'selected' : ''}>${'★'.repeat(n)}${'☆'.repeat(5 - n)} (${n})</option>`).join('')}</select></div>
      <div class="mb-2"><label class="form-label" for="f-text">${t('yourExperience')}</label><textarea class="form-control" id="f-text" name="text" rows="3" maxlength="600">${esc(mine?.text || '')}</textarea></div>
      <button class="btn btn-primary btn-sm" type="submit">${mine ? t('save') : t('publishReview')}</button>${mine ? ` <button type="button" class="btn btn-outline-danger btn-sm" data-act="del-review" data-id="${esc(mine.id)}">${t('delete')}</button>` : ''}</form>` : '';
  return `<section><h2>${t('reviews')} ${r.n ? `<span class="count-text">${AM.stars(r.avg, r.n)}</span>` : ''}</h2>${form}${list.length ? list.map(x => `<article class="review"><div class="d-flex justify-content-between flex-wrap gap-1"><strong>${esc(x.authorName)}</strong><span class="muted small">${esc(AM.fmtDate(new Date(x.created).toISOString().slice(0, 10)))}</span></div>${AM.stars(x.rating, 1, false)}${x.text ? `<p class="mb-0 mt-1">${esc(x.text)}</p>` : ''}</article>`).join('') : `<p class="muted">${t('noReviews')}${AM.current() && !AM.canReview(c) ? ' ' + t('reviewHint') : ''}</p>`}</section>`;
}

function phoneBlock(c) {
  const p = AM.userById(c.owner);
  if (!p || !p.phone) return `<div class="book-phone"><div class="bp-title">${ic('phone')} ${t('helpline')}</div><p class="small muted mb-2">${t('helplineText')}</p><a class="btn btn-outline-secondary w-100" href="tel:${AM.HELPLINE.replace(/[^\d+]/g, '')}">${t('callProvider', { phone: AM.HELPLINE })}</a><div class="small muted mt-1">${t('helplineHours')}</div></div>`;
  return `<div class="book-phone"><div class="bp-title">${ic('phone')} ${t('bookByPhone')}</div><a class="btn btn-outline-secondary w-100" href="tel:${esc(p.phone.replace(/[^\d+]/g, ''))}">${t('callProvider', { phone: esc(p.phone) })}</a>${p.phoneHours ? `<div class="small muted mt-1">${t('phoneHours')}: ${esc(p.phoneHours)}</div>` : ''}</div>`;
}
function bookPanel(c) {
  const u = AM.current(), dates = AM.bookableDates(c);
  const fr = AM.feeRateFor(u), pct = Math.round(fr * 100);
  const head = `<div class="book-head"><div class="price-big">${(+c.price) === 0 ? t('freeOfCharge') : esc(AM.money(AM.unitWithFee(c, u)))}</div>${(+c.price) === 0 ? '' : `<div class="per">${c.priceType === 'lump' ? t('lumpLong') : t('perLong')}${fr ? ` · ${t('feeIncluded', { pct })}` : ''}</div>`}${fr && (+c.price) > 0 ? `<div class="fee-note">${t('feeNoteCare', { pct })}</div>` : ''}</div>`;
  const wrap = body => `<div class="book-panel" id="booking">${head}<div class="book-body pt-3">${body}</div></div>`;
  if (AM.isOwner(c)) return wrap(`<p class="booked-note">${ic('check')} ${t('yourCourse')}</p><div class="d-grid gap-2"><a class="btn btn-primary" href="#/edit/${esc(c.id)}">${ic('edit')} ${t('editCourse')}</a><a class="btn btn-outline-secondary" href="#/attendees/${esc(c.id)}">${ic('users')} ${t('participantsView')}</a></div>`);
  if (u && u.role === 'provider') return wrap(`<p class="booked-note">${ic('user')} ${t('providersCannotBook')}</p>`);
  if (!AM.upcomingDates(c).length) return wrap(`<p class="booked-note">${ic('clock')} ${t('ended')}</p>`);
  if (!dates.length) return wrap(`<p class="booked-note">${ic('clock')} ${t('fullyBooked')}</p>${phoneBlock(c)}`);
  const guest = !u, coord = !!u && u.role === 'coordinator', maxFree = Math.max(1, Math.max(...dates.map(d => AM.freeSpots(c, d))));
  const maxC = coord ? maxFree : guest ? Math.min(4, maxFree) : 1, many = coord || guest;
  if (guest) AM.returnTo = `#/course/${c.id}`;
  return `<div class="book-panel" id="booking">${head}
    <form id="booking-form" class="book-form" data-course="${esc(c.id)}" novalidate>
    <div class="book-body pt-3">
      ${guest ? `<div class="mb-3"><h2 class="h6 mb-1">${t('guestBookTitle')}</h2><p class="small muted mb-0">${t('guestBookText')}</p></div>` : ''}
      <fieldset class="datepick"><legend class="form-label">${t('selectDates')}</legend>${dates.map(d => `<label class="dateopt"><input type="checkbox" name="dates" value="${d}"><span class="dateopt-main"><span class="dateopt-top"><strong>${esc(AM.fmtLong(d))}</strong></span><span class="dateopt-sub"><span>${esc(AM.timeRange(c))}</span><span>${AM.placesLeftText(c, d)}</span></span></span></label>`).join('')}</fieldset>
      <div class="mb-3"><div class="form-label" id="names-l">${many ? t('attendeeNames') : t('yourName')} <span class="req" aria-hidden="true">*</span></div>
        <div class="participant-list" id="names" role="group" aria-labelledby="names-l"></div>
        ${many ? `<button type="button" class="btn btn-outline-secondary btn-sm mt-2" id="add-person" data-max="${maxC}">${ic('plus')} ${t('addPerson')}</button><div class="form-text">${t('attendeeHelp')} ${t('maxPerDate', { n: maxC })}</div>` : ''}</div>
      <div class="mb-3"><label class="form-label" for="f-phone">${guest ? t('yourPhone') : t('phone')} ${guest ? '<span class="req" aria-hidden="true">*</span>' : `<span class="muted fw-normal">(${t('optional')})</span>`}</label><input class="form-control" id="f-phone" name="phone" type="tel" value="${esc(u?.phone || '')}" autocomplete="tel" ${guest ? 'required' : ''}></div>
      ${guest ? `<div class="mb-3"><label class="form-label" for="f-gemail">${t('guestEmail')} <span class="muted fw-normal">(${t('optional')})</span></label><input class="form-control" id="f-gemail" name="email" type="email" autocomplete="email"></div>` : ''}
      <div class="mb-3"><label class="form-label" for="f-note">${t('noteToProvider')} <span class="muted fw-normal">(${t('optional')})</span></label><textarea class="form-control" id="f-note" name="note" rows="2" maxlength="400"></textarea><div class="form-text">${t('noHealthData')}</div></div>
      <fieldset class="paychoice"><legend class="form-label">${t('payMethod')}</legend>${(guest ? [['site', 'paySite', 'paySiteHelp'], ['online', 'payOnline', 'payOnlineHelp']] : [['invoice', 'payInvoice', 'payInvoiceHelp'], ['online', 'payOnline', 'payOnlineHelp']]).map(([v, l, h], i) => `<label class="payopt"><input type="radio" name="pay" value="${v}" ${i === 0 ? 'checked' : ''}><span><strong>${t(l)}</strong><small>${t(h)}</small></span></label>`).join('')}<a class="small" href="#/costs" target="_blank">${t('costsLink')}</a></fieldset>
      <label class="form-check"><input class="form-check-input" type="checkbox" name="terms" required><span class="form-check-label">${t('acceptTerms')} <a href="#/terms" target="_blank">${t('terms')}</a></span></label>
    </div>
    <div class="book-foot"><div id="breakdown" class="breakdown" aria-live="polite"></div><div class="book-total"><span>${fr ? t('totalInclFee') : t('total')}</span><strong class="price-big" id="total">${esc(AM.money(0))}</strong></div><p class="demo-note" role="note">${t('demoBookNote')}</p><button class="btn btn-primary w-100" type="submit">${t('book')}</button><p class="policy">${t('cancelPolicy')}</p></div></form>
    ${phoneBlock(c)}
    ${guest ? `<div class="book-alt"><span>${t('haveAccountLogin')}</span> <a href="#/login">${t('login')}</a> · <a href="#/register">${t('register')}</a></div>` : ''}</div>`;
}

function html({ id }) {
  const c = AM.courseById(id);
  if (!c || (c.status === 'draft' && !AM.isOwner(c))) return AM.pageHead(t('details')) + AM.empty(t('notFound'), 'search', `<a class="btn btn-primary btn-sm" href="#/search">${t('backToSearch')}</a>`);
  const r = AM.ratingOf(c.id), p = AM.userById(c.owner), nb = AM.nextBookable(c);
  const facts = [
    `<li>${ic('pin')}<span>${esc(c.location)}${AM.tx(c, 'venue') ? ' · ' + esc(AM.tx(c, 'venue')) : ''}</span></li>`,
    `<li>${ic('clock')}<span>${esc(AM.timeRange(c))} · ${t('minutes', { n: c.duration })}</span></li>`,
    c.accessible ? `<li>${ic('accessible')}<span>${t('accessible')}</span></li>` : '',
    `<li>${AM.stars(r.avg, r.n)}</li>`
  ].join('');
  return `<div class="detail-page"><div class="crumbs"><a href="#/search">${t('search')}</a>${ic('right')}<a href="#/provider/${esc(c.owner)}">${esc(p?.name || '')}</a>${ic('right')}<span>${esc(AM.tx(c, 'title'))}</span></div>
  <div class="detail"><div>
    <div class="detail-head"><div class="d-flex flex-wrap gap-2 align-items-center">${c.status === 'draft' ? `<span class="badge text-bg-warning">${t('draft')}</span>` : ''}${AM.tags(AM.catLabels(c.categories))}</div><h1>${esc(AM.tx(c, 'title'))}</h1><ul class="facts">${facts}</ul>
      <div class="d-flex flex-wrap gap-2 mb-3">${AM.favBtn('course', c.id, '', true)}<button type="button" class="btn btn-outline-secondary" data-act="copylink">${ic('copy')} ${t('copyLink')}</button>${nb ? `<button type="button" class="btn btn-outline-secondary" data-act="ics-course" data-id="${esc(c.id)}">${ic('calendar')} ${t('addToCalendar')}</button>` : ''}</div></div>
    ${AM.gallery(c, AM.tx(c, 'title'))}
    <section><h2>${t('aboutCourse')}</h2><p class="pre-line">${esc(AM.tx(c, 'description'))}</p></section>
    <section><h2>${t('dates')}</h2>${sessionsTable(c)}</section>
    <section><h2>${t('provider')}</h2><div class="panel d-flex gap-3 align-items-center flex-wrap"><img class="prov-thumb" src="${esc(AM.coverOf(p || { id: 'x' }))}" alt=""><div class="flex-grow-1"><a class="fw-bold" href="#/provider/${esc(c.owner)}">${esc(p?.name || '')}</a><div class="muted small">${esc(p?.address || '')}</div>${AM.stars(AM.providerRating(c.owner).avg, AM.providerRating(c.owner).n)}</div><div class="d-flex gap-2 flex-wrap"><a class="btn btn-outline-secondary btn-sm" href="#/provider/${esc(c.owner)}">${t('viewProfile')}</a><a class="btn btn-outline-secondary btn-sm" href="mailto:${esc(p?.contactEmail || p?.email || '')}?subject=${encodeURIComponent(AM.tx(c, 'title'))}">${ic('mail')} ${t('contactProvider')}</a></div></div></section>
    ${reviewsBlock(c)}
  </div><aside>${bookPanel(c)}</aside></div>
  ${(!AM.isOwner(c) && AM.upcomingDates(c).length && (!AM.current() || AM.current().role !== 'provider')) ? `<div class="book-cta"><div><strong>${(+c.price) === 0 ? t('freeOfCharge') : esc(AM.money(c.price))}</strong> <span class="muted small">${c.priceType === 'lump' ? t('lump') : t('per')}</span></div><button type="button" class="btn btn-primary" data-scroll="#booking">${t('book')}</button></div>` : ''}</div>`;
}

function mount({ id }) {
  const c = AM.courseById(id); if (!c) return;
  const form = $('#booking-form');
  if (form) {
    const u = AM.current(), many = !u || u.role === 'coordinator', names = $('#names'), addBtn = $('#add-person');
    const maxC = addBtn ? +addBtn.dataset.max || 1 : 1;
    const dates = () => $$('[name=dates]:checked', form).map(x => x.value);
    const count = () => Math.max(1, $$('[name=name]', form).length);
    const rowHtml = (i, val) => `<div class="name-row"><input class="form-control" name="name" required aria-required="true" autocomplete="${i === 0 && (!u || u.role !== 'coordinator') ? 'name' : 'off'}" aria-label="${esc(t('attendee'))} ${i + 1}" placeholder="${esc(t('attendee'))} ${i + 1}${i === 0 ? ' *' : ''}" value="${esc(val || '')}">${i > 0 ? `<button type="button" class="btn btn-outline-secondary name-remove" aria-label="${esc(t('removePerson'))} ${i + 1}" title="${esc(t('removePerson'))}">${ic('x')}</button>` : ''}</div>`;
    const renumber = () => { $$('.name-row', names).forEach((r, i) => { const inp = $('input', r); inp.placeholder = `${t('attendee')} ${i + 1}${i === 0 ? ' *' : ''}`; inp.setAttribute('aria-label', `${t('attendee')} ${i + 1}`); }); };
    const total = () => {
      const p = AM.priceParts(c, count(), dates().length, u);
      $('#total').textContent = AM.money(p.total);
      $('#breakdown').innerHTML = p.fee > 0 ? `<div class="bd-row"><span>${t('basePrice')}</span><span>${esc(AM.money(p.base))}</span></div><div class="bd-row"><span>${t('bookingFee', { pct: Math.round(p.rate * 100) })}</span><span>${esc(AM.money(p.fee))}</span></div>` : '';
      if (addBtn) addBtn.disabled = count() >= maxC;
    };
    names.innerHTML = rowHtml(0, u && u.role !== 'coordinator' ? u.name : '');
    if (addBtn) addBtn.onclick = () => { if (count() >= maxC) return; names.insertAdjacentHTML('beforeend', rowHtml(count(), '')); total(); $$('[name=name]', names).pop().focus(); };
    names.addEventListener('click', e => { const r = e.target.closest('.name-remove'); if (!r) return; r.closest('.name-row').remove(); renumber(); total(); });
    form.addEventListener('change', e => { if (e.target.name === 'dates') total(); });
    form.addEventListener('submit', e => { e.preventDefault(); submitBooking(c, form, count, dates); });
    total();
  }
  const rf = $('#review-form'); if (rf) rf.addEventListener('submit', e => {
    e.preventDefault(); const u = AM.current(), d = Object.fromEntries(new FormData(rf));
    let r = state.reviews.find(x => x.courseId === c.id && x.user === u.id);
    const data = { rating: Math.min(5, Math.max(1, +d.rating || 5)), text: String(d.text || '').trim().slice(0, 600) };
    if (r) Object.assign(r, data, { created: Date.now() }); else state.reviews.push({ id: AM.uid(), courseId: c.id, user: u.id, authorName: u.name.split(/\s+/).map((w, i) => i ? w[0] + '.' : w).join(' '), created: Date.now(), ...data });
    AM.save(); AM.notify(t('reviewSaved')); AM.render(true);
  });
}

function submitBooking(c, form, count, dates) {
  const u = AM.current(), guest = !u, ds = dates(), n = count(), names = $$('[name=name]', form).map(i => i.value.trim()).filter(Boolean);
  const firstEmpty = $$('[name=name]', form).find(i => !i.value.trim());
  const fresh = AM.courseById(c.id);
  if (!ds.length) return AM.notify(t('dateRequired'), 'error');
  if (names.length !== n) { if (firstEmpty) firstEmpty.focus(); return AM.notify(t('namesRequired'), 'error'); }
  if (ds.some(d => !AM.isDateStr(d) || AM.freeSpots(fresh, d) < n)) return AM.notify(t('capacityError'), 'error');
  const phone = form.phone.value.trim(), email = form.email ? form.email.value.trim() : '';
  if (guest && !phone) return AM.notify(t('phoneRequired'), 'error');
  if (guest && email && !/^\S+@\S+\.\S+$/.test(email)) return AM.notify(t('emailInvalid'), 'error');
  if (!form.terms.checked) return AM.notify(t('termsRequired'), 'error');
  const payPick = (form.querySelector('[name=pay]:checked') || {}).value || (guest ? 'site' : 'invoice');
  const b = { payment: payPick === 'online' ? 'open' : payPick, id: AM.uid(), ref: AM.refCode(), courseId: fresh.id, owner: fresh.owner, user: u ? u.id : null, ...(guest ? { guest: { name: names[0], phone, email } } : {}), title: fresh.title, location: fresh.location, venue: fresh.venue || '', startTime: fresh.startTime, duration: fresh.duration, dates: ds.sort(), attendees: names, phone, note: form.note.value.trim(), ...(() => { const p = AM.priceParts(fresh, n, ds.length, u); return { base: p.base, fee: p.fee, feeRate: p.rate, total: p.total }; })(), status: 'confirmed', created: Date.now() };
  state.bookings.push(b);
  if (u && b.phone && !u.phone) u.phone = b.phone;
  if (!AM.save()) { state.bookings.pop(); return; }
  AM.notify(t('booked')); AM.go(b.payment === 'open' ? `pay/${b.id}` : `booking/${b.id}`);
}

document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  if (a.dataset.act === 'copylink') {
    const url = location.href;
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => AM.notify(t('linkCopied')), () => { window.prompt(t('copyLink'), url); });
  }
  if (a.dataset.act === 'ics-course') {
    const c = AM.courseById(a.dataset.id); if (!c) return;
    const fake = [{ status: 'confirmed', ref: 'AM-' + c.id, title: c.title, location: c.location, venue: c.venue, startTime: c.startTime, duration: c.duration, dates: AM.upcomingDates(c), attendees: [] }];
    AM.download(`${c.title.replace(/[^\w]+/g, '-')}.ics`, 'text/calendar', AM.icsFor(fake, true));
  }
  if (a.dataset.act === 'del-review') {
    const i = state.reviews.findIndex(r => r.id === a.dataset.id); if (i >= 0 && state.reviews[i].user === AM.current()?.id) { state.reviews.splice(i, 1); AM.save(); AM.notify(t('reviewDeleted')); AM.render(true); }
  }
});
document.addEventListener('click', e => { const s = e.target.closest('[data-scroll]'); if (s) { const el = $(s.dataset.scroll); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });

AM.views.course = { title: a => AM.courseById(a.id)?.title || t('details'), html, mount };
})();
