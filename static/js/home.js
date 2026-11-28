/* ActiveMatch – home page (welcome banner, categories, upcoming courses, how it works, who it is for) */
(() => {
'use strict';
const AM = window.AM, { $, esc, t, tn, ic } = AM;

Object.assign(AM.T, {
  "home": ["Home", "Start"],
  "browseCourses": ["Find courses", "Kurse finden"],
  "whoAccTitle": ["Barrier-free courses", "Barrierefreie Kurse"],
  "whoAccText": ["{n} courses have step-free access – handy with a walker or wheelchair. Look for the wheelchair symbol.", "{n} Kurse sind stufenlos zugänglich – praktisch mit Rollator oder Rollstuhl. Achten Sie auf das Rollstuhl-Symbol."],
  "whoAccBtn": ["Show barrier-free courses", "Barrierefreie Kurse zeigen"],
  "heroKicker": ["Courses & activities near you", "Kurse & Aktivitäten in Ihrer Nähe"],
  "heroTitle": ["Stay active, creative and connected", "Aktiv, kreativ und verbunden bleiben"],
  "heroText": ["Discover friendly courses for movement, creativity and togetherness – and book your place in a few clicks.", "Entdecken Sie Kurse für Bewegung, Kreativität und Gemeinschaft – und buchen Sie Ihren Platz mit wenigen Klicks."],
  "heroSearch": ["What would you like to do? e.g. yoga, painting, singing", "Was möchten Sie tun? z. B. Yoga, Malen, Singen"],
  "allCourses": ["Browse all courses", "Alle Kurse ansehen"],
  "joinFree": ["Register for free", "Kostenlos registrieren"],
  "statCourses": ["courses", "Kurse"],
  "statProviders": ["providers", "Anbieter"],
  "statPlaces": ["places", "Orte"],
  "exploreTitle": ["Explore by interest", "Nach Interesse entdecken"],
  "exploreText": ["Pick a topic to see all matching courses.", "Wählen Sie ein Thema, um alle passenden Kurse zu sehen."],
  "nCourses": ["{n} courses", "{n} Kurse"],
  "nCourses_one": ["1 course", "1 Kurs"],
  "upcomingTitle": ["Coming up soon", "Demnächst"],
  "upcomingText": ["Courses with free places in the next few weeks.", "Kurse mit freien Plätzen in den nächsten Wochen."],
  "seeAll": ["See all courses", "Alle Kurse ansehen"],
  "howTitle": ["How it works", "So funktioniert es"],
  "how1Title": ["Find", "Finden"],
  "how1Text": ["Search by topic, place, date or price – or browse the categories.", "Suchen Sie nach Thema, Ort, Datum oder Preis – oder stöbern Sie in den Kategorien."],
  "how2Title": ["Book", "Buchen"],
  "how2Text": ["Choose a date and reserve your place. You can also book for a group.", "Wählen Sie einen Termin und reservieren Sie Ihren Platz – auch für Gruppen."],
  "how3Title": ["Enjoy", "Geniessen"],
  "how3Text": ["Add the date to your calendar, take part and share your rating.", "Termin in den Kalender übernehmen, teilnehmen und bewerten."],
  "whoTitle": ["Made for everyone involved", "Für alle Beteiligten gemacht"],
  "whoPartTitle": ["For participants", "Für Teilnehmende"],
  "whoPartText": ["Find activities that suit you, save favourites and keep track of your bookings.", "Passende Angebote finden, Favoriten speichern und Buchungen im Blick behalten."],
  "whoCareTitle": ["For care homes", "Für Alters- und Pflegeheime"],
  "whoCareText": ["Coordinators can book outings and courses for several residents at once.", "Koordinierende buchen Ausflüge und Kurse für mehrere Bewohnende auf einmal."],
  "whoProvTitle": ["For course providers", "Für Kursanbieter"],
  "whoProvText": ["Publish courses, manage dates and participants, and export lists.", "Kurse veröffentlichen, Termine und Teilnehmende verwalten, Listen exportieren."],
  "ctaTitle": ["Ready to try something new?", "Lust, etwas Neues auszuprobieren?"],
  "ctaText": ["Create a free account or log in with one of the demo accounts.", "Erstellen Sie ein kostenloses Konto oder melden Sie sich mit einem Demo-Konto an."]
});

const step = (n, icon, title, text) => `<li class="how-step"><span class="how-icon">${ic(icon)}</span><span class="how-num">${n}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></li>`;
const who = (img, title, text, href, label) => `<article class="who-card"><img src="static/img/${img}.jpg" alt=""><div class="who-body"><h3>${esc(title)}</h3><p>${esc(text)}</p><a class="btn btn-outline-secondary btn-sm" href="${href}">${esc(label)} ${ic('right')}</a></div></article>`;

function html() {
  const u = AM.current(), pub = AM.publishedCourses().filter(c => AM.upcomingDates(c).length);
  const cats = AM.allCategories().map(cat => ({ cat, n: pub.filter(c => (c.categories || []).includes(cat)).length })).filter(x => x.n).sort((a, b) => b.n - a.n || AM.catLabel(a.cat).localeCompare(AM.catLabel(b.cat)));
  const soon = pub.filter(c => AM.nextBookable(c)).sort((a, b) => (AM.nextBookable(a) || '').localeCompare(AM.nextBookable(b) || '')).slice(0, 4);
  const accN = pub.filter(c => c.accessible).length, places = new Set(pub.map(c => c.location)).size, provs = AM.providerList().filter(p => pub.some(c => c.owner === p.id)).length;

  return `<div class="home">
  <section class="hero">
    <img class="hero-img" src="static/img/hero.jpg" alt="">
    <div class="hero-inner">
      <span class="kicker">${esc(t('heroKicker'))}</span>
      <h1>${esc(t('heroTitle'))}</h1>
      <p class="lead">${esc(t('heroText'))}</p>
      <form class="hero-search" id="hero-search" role="search">
        <span class="field-wrap">${ic('search')}<input class="form-control" id="hero-q" type="search" autocomplete="off" placeholder="${esc(t('heroSearch'))}" aria-label="${esc(t('heroSearch'))}"></span>
        <button class="btn btn-primary" type="submit">${esc(t('find'))}</button>
      </form>
      <div class="hero-actions"><a class="btn btn-light" href="#/search">${esc(t('allCourses'))}</a>${u ? '' : `<a class="btn btn-ghost" href="#/register">${esc(t('joinFree'))}</a>`}</div>
      <ul class="hero-stats"><li><strong>${pub.length}</strong> ${esc(t('statCourses'))}</li><li><strong>${provs}</strong> ${esc(t('statProviders'))}</li><li><strong>${places}</strong> ${esc(t('statPlaces'))}</li></ul>
    </div>
  </section>

  ${accN ? `<a class="acc-strip" href="#/search?acc=1"><span class="acc-badge">${ic('accessible')}</span><span class="acc-text"><strong>${esc(t('whoAccTitle'))}</strong><span>${esc(t('whoAccText', { n: accN }))}</span></span><span class="acc-go">${esc(t('whoAccBtn'))} ${ic('right')}</span></a>` : ''}

  <section class="home-sec">
    <div class="sec-head"><div><h2>${esc(t('exploreTitle'))}</h2><p>${esc(t('exploreText'))}</p></div></div>
    <div class="cat-grid">${cats.map(({ cat, n }) => `<a class="cat-tile" href="#/search?cat=${encodeURIComponent(cat)}"><img src="${esc(AM.categoryPhoto(cat))}" alt="" loading="lazy"><span class="cat-label"><strong>${esc(AM.catLabel(cat))}</strong><small>${esc(tn('nCourses', n))}</small></span></a>`).join('')}</div>
  </section>

  ${soon.length ? `<section class="home-sec">
    <div class="sec-head"><div><h2>${esc(t('upcomingTitle'))}</h2><p>${esc(t('upcomingText'))}</p></div><a class="btn btn-outline-secondary" href="#/search">${esc(t('seeAll'))} ${ic('right')}</a></div>
    <div class="soon-grid">${soon.map(AM.courseCard).join('')}</div>
  </section>` : ''}

  <section class="home-sec how">
    <h2>${esc(t('howTitle'))}</h2>
    <ol class="how-steps">${step(1, 'search', t('how1Title'), t('how1Text'))}${step(2, 'calendar', t('how2Title'), t('how2Text'))}${step(3, 'heart', t('how3Title'), t('how3Text'))}</ol>
  </section>

  <section class="home-sec">
    <div class="sec-head"><div><h2>${esc(t('whoTitle'))}</h2></div></div>
    <div class="who-grid">
      ${who('who-participants', t('whoPartTitle'), t('whoPartText'), '#/search', t('browseCourses'))}
      ${who('who-carehomes', t('whoCareTitle'), t('whoCareText'), u ? '#/search' : '#/register', u ? t('browseCourses') : t('joinFree'))}
      ${who('who-providers', t('whoProvTitle'), t('whoProvText'), u ? '#/search' : '#/register', u ? t('browseCourses') : t('joinFree'))}
    </div>
  </section>

  ${u ? '' : `<section class="cta-band"><div><h2>${esc(t('ctaTitle'))}</h2><p>${esc(t('ctaText'))}</p></div><div class="d-flex gap-2 flex-wrap"><a class="btn btn-light" href="#/register">${esc(t('joinFree'))}</a><a class="btn btn-ghost" href="#/login">${esc(t('login'))}</a></div></section>`}
  </div>`;
}

function mount() {
  const f = $('#hero-search');
  if (f) f.addEventListener('submit', e => { e.preventDefault(); const q = $('#hero-q').value.trim(); location.hash = '#/search' + (q ? '?q=' + encodeURIComponent(q) : ''); });
}

AM.views.home = { title: () => t('home'), html, mount };

/* ---- image credits page (#/credits) ---- */
Object.assign(AM.T, {
  "creditsIntro": ["All photos on this website are free stock images from Unsplash, used under the Unsplash License (free to use, no attribution required). We list them here anyway.", "Alle Fotos auf dieser Website sind kostenlose Stockfotos von Unsplash, verwendet unter der Unsplash-Lizenz (frei nutzbar, Namensnennung nicht erforderlich). Wir führen sie hier trotzdem auf."],
  "creditsIllustration": ["The photos are for illustration only. The people shown are not connected to any provider, care home or to this university student project.", "Die Fotos dienen nur der Illustration. Die abgebildeten Personen stehen in keiner Verbindung zu einem Anbieter, einem Heim oder diesem studentischen Hochschulprojekt."],
  "creditsLicense": ["Unsplash License", "Unsplash-Lizenz"],
  "creditsSource": ["Source", "Quelle"]
});
const PHOTOS = [["hero", "photo-1559234938-b60fff04894d"], ["search-hero", "photo-1454418747937-bd95bb945625"], ["c1", "photo-1588286840104-8957b019727f"], ["c2", "photo-1513364776144-60967b0f800f"], ["c3", "photo-1511671782779-c97d3d27a1d4"], ["c4", "photo-1544367567-0f2fcb009e0b"], ["c5", "photo-1439066615861-d1af74d74000"], ["c6", "photo-1517245386807-bb43f82c33c4"], ["c7", "photo-1529699211952-734e80c4d42b"], ["c8", "photo-1523348837708-15d4a09cfac2"], ["c9", "photo-1504609813442-a8924e83f76e"], ["c10", "photo-1441974231531-c6227db76b6e"], ["cat-movement", "photo-1551632811-561732d1e306"], ["cat-creative", "photo-1460661419201-fd4cecdf8a8b"], ["cat-arts", "photo-1579762715118-a6f1d4b934f1"], ["cat-music", "photo-1514320291840-2e0a9bf2a9ae"], ["cat-social", "photo-1495474472287-4d71bcdd2085"], ["cat-health", "photo-1490750967868-88aa4486c946"], ["cat-mind", "photo-1506126613408-eca07ce68773"], ["cat-digital", "photo-1516321318423-f06f85e504b3"], ["cat-nature", "photo-1447752875215-b2761acb3c5d"], ["cat-dance", "photo-1503095396549-807759245b35"], ["cat-default", "photo-1566616213894-2d4e1baee5d8"], ["provider-1", "photo-1559234938-b60fff04894d"], ["provider-2", "photo-1501785888041-af3ef285b470"], ["who-participants", "photo-1566616213894-2d4e1baee5d8"], ["who-carehomes", "photo-1593100126453-19b562a800c1"], ["who-providers", "photo-1452860606245-08befc0ff44b"]];
AM.views.credits = {
  title: () => t('credits'),
  html: () => AM.pageHead(t('credits'), t('creditsIntro')) + `<div class="alert alert-info" role="note">${esc(t('creditsIllustration'))} <a href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer">${esc(t('creditsLicense'))}</a></div>
    <ul class="credit-grid">${PHOTOS.map(([f, id]) => `<li><img src="static/img/${f}.jpg" alt="" loading="lazy"><span><code>${esc(f)}.jpg</code><a href="https://images.unsplash.com/${id}" target="_blank" rel="noopener noreferrer">${esc(t('creditsSource'))}: Unsplash ${esc(id.replace('photo-', ''))}</a></span></li>`).join('')}</ul>`
};

})();
