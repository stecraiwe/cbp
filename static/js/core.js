/* ActiveMatch – core: utilities, icons, persistent state, domain helpers, shared UI components.
   Browser-only. No network access, no backend. */
(() => {
'use strict';
const AM = window.AM = window.AM || { views: {} };

/* ---------- tiny helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const refCode = () => 'AM-' + Math.random().toString(36).slice(2, 8).toUpperCase();
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const parseYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (n, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + n); return ymd(d); };
const debounce = (fn, ms = 160) => { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; };
const hash = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const uniq = a => [...new Set(a)];
const splitList = s => uniq(String(s || '').split(',').map(x => x.trim()).filter(Boolean));
const isDateStr = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s));
const isTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s));
Object.assign(AM, { $, $$, esc, uid, refCode, today, ymd, parseYmd, addDays, debounce, hash, uniq, splitList, isDateStr, isTime });

/* ---------- icons (inline SVG, stroke style) ---------- */
const ICONS = {
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>',
  filter: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  down: '<polyline points="6 9 12 15 18 9"/>',
  left: '<polyline points="15 18 9 12 15 6"/>',
  right: '<polyline points="9 18 15 12 9 6"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  print: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  accessible: '<circle cx="12" cy="4.5" r="1.8"/><path d="M12 8v6h5l2 5"/><path d="M8.5 11.5A5 5 0 1 0 15 18"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>'
};
const ic = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
AM.ic = ic;

/* ---------- state ---------- */
const STORE = 'activematch.v4', OLD_STORE = 'activematch.v3';
const state = AM.state = {};

/* German texts for the demo content (base texts are English). Users can edit/add translations in the forms. */
const LANGS = [{ code: 'en', label: 'English', short: 'EN' }, { code: 'de', label: 'Deutsch', short: 'DE' }];
AM.LANGS = LANGS;
const SEED_CAT_DE = { 'Movement': 'Bewegung', 'Health': 'Gesundheit', 'Creative workshops': 'Kreativ-Workshops', 'Arts': 'Kunst', 'Music': 'Musik', 'Social': 'Geselligkeit', 'Mind': 'Kopf & Gedächtnis', 'Digital': 'Digital', 'Nature': 'Natur', 'Dance': 'Tanz' };
const SEED_COURSE_DE = {
  c1: { title: 'Sanfte Bewegung & Gleichgewicht', description: 'Ein freundliches Bewegungstraining für Gleichgewicht, Beweglichkeit und mehr Sicherheit im Alltag. Die Übungen lassen sich an jede Verfassung anpassen und werden stehend oder sitzend ausgeführt.' },
  c2: { title: 'Kreativer Nachmittag: Aquarellmalen', description: 'Entdecken Sie Farben und Ihre kreative Seite in entspannter Runde. Alle Materialien sind inbegriffen, Vorkenntnisse braucht es keine.' },
  c3: { title: 'Gemeinsam singen: Evergreens', description: 'Ein fröhlicher Musiknachmittag mit bekannten Liedern, Rhythmus und schönen Erinnerungen. Liedtexte im Grossdruck liegen bereit.' },
  c4: { title: 'Stuhl-Yoga', description: 'Sanftes Yoga ganz auf dem Stuhl: Atmen, Dehnen und Entspannen. Ideal, wenn Stehen mühsam ist.' },
  c5: { title: 'Tai-Chi am See', description: 'Langsame, fliessende Bewegungen am Seeufer (bei schlechtem Wetter drinnen). Gut für Gleichgewicht und innere Ruhe.' },
  c6: { title: 'Smartphone-Café', description: 'Bringen Sie Ihr Handy oder Tablet mit und stellen Sie Ihre Fragen: Nachrichten, Fotos, Videoanrufe und sicher unterwegs im Netz.' },
  c7: { title: 'Gedächtnisspiele & Gehirnjogging', description: 'Spielerische Übungen für Aufmerksamkeit, Gedächtnis und Wortfindung in entspannter Runde, anschliessend Kaffee.' },
  c8: { title: 'Gartennachmittag: Kräuter & Balkon', description: 'Bepflanzen Sie Ihre eigene Kräuterkiste und erfahren Sie, wie sie auf Balkon oder Fensterbank gedeiht. Erde, Töpfe und Pflanzen sind inbegriffen.' },
  c9: { title: 'Volkstanz für Einsteiger', description: 'Einfache Volkstänze im Sitzen und Stehen zu Live-Akkordeonmusik. Weder Partner noch Vorkenntnisse nötig.' },
  c10: { title: 'Herbstspaziergang mit Plaudern', description: 'Ein gemütlicher, geführter Spaziergang mit Plauderpausen. Entwurf – noch nicht veröffentlicht.' }
};
const SEED_USER_DE = {
  'demo-provider': { description: 'Wir schaffen Bewegung, Kreativität und Begegnung für ältere Menschen – inklusiv und mit Herz. Unsere Kursleitenden sind im Umgang mit unterschiedlichen Fähigkeiten geschult, jede Stunde lässt sich an die Gruppe anpassen.' },
  'demo-provider-2': { description: 'Kleine Kurse rund um den Zürichsee: sanfter Sport, Gärtnern, Gedächtnistraining und digitale Alltagshilfe. Freundlich, geduldig und immer in kleinen Gruppen.' }
};
const seedCatTr = () => Object.fromEntries(Object.entries(SEED_CAT_DE).map(([k, v]) => [k, { de: v }]));
/* fill in German demo texts / category names where they are missing (older saved data, restored backups) */
function upgrade(x) {
  x.catTr = x.catTr && typeof x.catTr === 'object' ? x.catTr : {};
  Object.entries(seedCatTr()).forEach(([k, v]) => { if (!(k in x.catTr)) x.catTr[k] = v; });
  (x.bookings || []).forEach(b => { if (b.base === undefined) { const co = (x.users || []).find(u => u.id === b.user && u.role === 'coordinator'); b.base = b.total; b.fee = co ? Math.round(b.total * 0.15 * 100) / 100 : 0; b.total = Math.round((b.base + b.fee) * 100) / 100; } });
  (x.courses || []).forEach(c => { if (!c.i18n) c.i18n = SEED_COURSE_DE[c.id] && /^c\d+$/.test(c.id) ? { de: { ...SEED_COURSE_DE[c.id] } } : {}; });
  (x.users || []).forEach(u => { if (u.role === 'provider' && !u.i18n) u.i18n = SEED_USER_DE[u.id] ? { de: { ...SEED_USER_DE[u.id] } } : {}; });
  return x;
}
AM.upgrade = upgrade;

const seed = () => {
  const d = n => addDays(n);
  const users = [
    { id: 'demo-provider', name: 'Lebensfreude Aktiv GmbH', email: 'provider@activematch.demo', password: 'demo1234', role: 'provider', phone: '+41 41 555 01 01', address: 'Bahnhofstrasse 12, 6003 Luzern', invoiceAddress: '', website: 'https://example.org/lebensfreude', contactEmail: 'info@lebensfreude.example', description: 'We create inclusive movement, creativity and social experiences for older adults. Our instructors are trained in working with mixed abilities, and every session can be adapted to the group.', activities: ['Movement', 'Creative workshops', 'Music'], images: [] },
    { id: 'demo-provider-2', name: 'Atelier Zürichsee', email: 'provider2@activematch.demo', password: 'demo1234', role: 'provider', phone: '+41 44 555 02 02', address: 'Seestrasse 120, 8700 Küsnacht', invoiceAddress: '', website: 'https://example.org/atelier-zuerichsee', contactEmail: 'hallo@atelier-zuerichsee.example', description: 'Small-group classes around the lake of Zurich: gentle sport, gardening, brain training and everyday digital skills. Friendly, patient and always in small groups.', activities: ['Mind', 'Digital', 'Nature', 'Dance'], images: [] },
    { id: 'demo-participant', name: 'Anna Beispiel', email: 'participant@activematch.demo', password: 'demo1234', role: 'participant', phone: '', address: 'Seestrasse 8, 6052 Hergiswil', invoiceAddress: '' },
    { id: 'demo-coordinator', name: 'Seniorenzentrum Sonnengarten', email: 'coordinator@activematch.demo', password: 'demo1234', role: 'coordinator', phone: '', company: 'Seniorenzentrum Sonnengarten', address: 'Gartenweg 4, 6005 Luzern', invoiceAddress: '' }
  ];
  const mk = (id, owner, title, description, location, venue, categories, price, priceType, capacity, dates, startTime, duration, accessible, n) => ({ id, owner, title, description, location, venue, categories, price, priceType, capacity, dates, startTime, duration, accessible, status: 'published', images: [], created: Date.now() - n * 1000 });
  const courses = [
    mk('c1', 'demo-provider', 'Gentle movement & balance', 'A friendly movement session focusing on balance, mobility and confidence. Exercises can be adapted to different abilities and are done standing or seated.', 'Luzern', 'Kursraum, Bahnhofstrasse 12', ['Movement', 'Health'], 25, 'person', 12, [d(-7), d(0), d(7)], '10:00', 60, true, 3),
    mk('c2', 'demo-provider', 'Creative afternoon: watercolour', 'Explore colour and creativity in a relaxed group. All materials are included and no previous experience is needed.', 'Kriens', 'Atelier Kriens, Obernauerstrasse 3', ['Creative workshops', 'Arts'], 180, 'lump', 10, [d(3)], '14:00', 120, true, 2),
    mk('c3', 'demo-provider', 'Sing-along classics', 'A joyful musical afternoon with familiar songs, rhythm and shared memories. Song sheets with large print are provided.', 'Horw', 'Begegnungszentrum Horw', ['Music', 'Social'], 18, 'person', 20, [d(10), d(17)], '15:00', 90, true, 1),
    mk('c4', 'demo-provider', 'Chair yoga', 'Gentle yoga entirely on a chair: breathing, stretching and relaxation. Suitable if standing is difficult.', 'Luzern', 'Kursraum, Bahnhofstrasse 12', ['Movement', 'Health'], 15, 'person', 8, [d(2), d(9), d(16)], '09:30', 45, true, 4),
    mk('c5', 'demo-provider-2', 'Tai chi by the lake', 'Slow, flowing movements practised outdoors at the lake shore (indoors in bad weather). Great for balance and calm.', 'Küsnacht', 'Seeanlage Küsnacht', ['Movement', 'Mind'], 22, 'person', 14, [d(1), d(8), d(15), d(22)], '09:00', 60, false, 10),
    mk('c6', 'demo-provider-2', 'Smartphone café', 'Bring your own phone or tablet and get answers to your questions: messaging, photos, video calls and staying safe online.', 'Zürich', 'Quartiertreff Wiedikon', ['Digital', 'Social'], 12, 'person', 8, [d(4), d(11)], '14:30', 90, true, 9),
    mk('c7', 'demo-provider-2', 'Memory games & brain jogging', 'Playful exercises for attention, memory and word-finding in a relaxed group, followed by coffee.', 'Winterthur', 'Café Hegi, Altstadt', ['Mind', 'Social'], 14, 'person', 16, [d(5), d(12)], '10:30', 75, true, 8),
    mk('c8', 'demo-provider-2', 'Garden afternoon: herbs & balcony', 'Plant your own herb box and learn how to care for it on a balcony or windowsill. Soil, pots and plants are included.', 'Uster', 'Gartenhof Uster', ['Nature', 'Creative workshops'], 20, 'person', 10, [d(6)], '13:30', 120, false, 7),
    mk('c9', 'demo-provider-2', 'Folk dance for beginners', 'Simple seated and standing folk dances to live accordion music. No partner and no experience needed.', 'Rapperswil', 'Kulturhaus Rapperswil', ['Dance', 'Music', 'Movement'], 16, 'person', 24, [d(9), d(16), d(23)], '16:00', 60, false, 6),
    Object.assign(mk('c10', 'demo-provider-2', 'Autumn walk & talk', 'An easy guided walk with conversation stops. Draft – not yet published.', 'Küsnacht', 'Treffpunkt Bahnhof Küsnacht', ['Nature', 'Social'], 0, 'person', 12, [d(12)], '14:00', 90, false, 5), { status: 'draft' })
  ];
  const bk = (id, ref, courseId, user, dates, attendees, status, ago) => { const c = courses.find(x => x.id === courseId); return { id, ref, courseId, owner: c.owner, user, title: c.title, location: c.location, venue: c.venue, startTime: c.startTime, duration: c.duration, dates, attendees, phone: '', note: '', total: totalFor(c, attendees.length, dates.length), status, created: Date.now() - ago * 864e5 }; };
  const bookings = [
    bk('b1', 'AM-DEMO01', 'c1', 'demo-participant', [d(-7)], ['Anna Beispiel'], 'confirmed', 9),
    bk('b2', 'AM-DEMO02', 'c5', 'demo-participant', [d(8)], ['Anna Beispiel'], 'confirmed', 2),
    bk('b3', 'AM-DEMO03', 'c3', 'demo-coordinator', [d(10)], ['Frau Meier', 'Herr Keller', 'Frau Brunner', 'Herr Steiner', 'Frau Albrecht', 'Herr Fischer'], 'confirmed', 1),
    Object.assign(bk('b4', 'AM-DEMO04', 'c4', 'demo-participant', [d(9)], ['Anna Beispiel'], 'cancelled', 3), { cancelledAt: Date.now() - 864e5, cancelledBy: 'user' })
  ];
  const rv = (id, courseId, authorName, rating, text, ago) => ({ id, courseId, user: null, authorName, rating, text, created: Date.now() - ago * 864e5 });
  const reviews = [
    rv('r1', 'c1', 'Maria K.', 5, 'Wonderful, very patient instructor. I feel steadier on my feet already.', 20),
    rv('r2', 'c1', 'Hans-Peter B.', 4, 'Good pace and a friendly group. The room could be a bit warmer.', 14),
    rv('r3', 'c2', 'Ruth S.', 4, 'Lovely afternoon, and I took my painting home.', 30),
    rv('r4', 'c3', 'Elisabeth W.', 5, 'So much fun – we sang the whole time!', 12),
    rv('r5', 'c5', 'Margrit L.', 5, 'The lake in the morning, calm and beautiful.', 18),
    rv('r6', 'c5', 'Walter H.', 5, 'Clear explanations, easy to follow.', 11),
    rv('r7', 'c5', 'Erika T.', 4, 'Very relaxing. Bring a jacket in autumn.', 6),
    rv('r8', 'c6', 'Beat M.', 4, 'Patient and practical. I finally understand video calls.', 15)
  ];
  return upgrade({ version: 4, lang: 'en', theme: null, current: null, users, courses, bookings, favorites: [], reviews });
};

/* booking fee: set by the platform, paid by care homes only, included in the price they see; providers always receive the base price */
const FEE_RATE = 0.15;
const feeRateFor = u => u && u.role === 'coordinator' ? FEE_RATE : 0;
const round2 = n => Math.round(n * 100) / 100;
const priceParts = (c, count, nDates, u) => { const base = round2(totalFor(c, count, nDates)), fee = round2(base * feeRateFor(u)); return { base, fee, total: round2(base + fee), rate: feeRateFor(u) }; };
const unitWithFee = (c, u) => round2((+c.price || 0) * (1 + feeRateFor(u)));
const received = b => b.base ?? b.total;   /* what the provider gets */
const totalFor = (c, count, nDates) => c.priceType === 'lump' ? (+c.price || 0) * nDates : (+c.price || 0) * count * nDates;

function migrate(old) {
  const s = seed();
  const out = { version: 4, lang: old.lang === 'de' ? 'de' : 'en', theme: old.theme === 'dark' ? 'dark' : (old.theme === 'light' ? 'light' : null), current: old.current || null, users: [], courses: [], bookings: [], favorites: [], reviews: [] };
  out.users = (old.users || []).map(u => ({ phone: '', website: '', contactEmail: '', ...u, images: u.images || (u.role === 'provider' ? [] : undefined), activities: u.activities || (u.role === 'provider' ? [] : undefined) }));
  out.courses = (old.courses || []).map(c => { const { image, ...rest } = c; return { venue: '', startTime: '10:00', duration: 60, accessible: false, status: 'published', ...rest, images: c.images || (image ? [image] : []) }; });
  out.bookings = (old.bookings || []).map(b => { const c = out.courses.find(x => x.id === b.courseId) || {}; return { ref: refCode(), location: c.location || '', venue: c.venue || '', startTime: c.startTime || '10:00', duration: c.duration || 60, phone: '', note: '', total: c.id ? totalFor(c, b.attendees.length, b.dates.length) : 0, ...b }; });
  out.favorites = Array.isArray(old.favorites) ? old.favorites.filter(f => f && f.type && f.id) : [];
  // add the second demo provider (+ courses, reviews) unless it already exists
  if (!out.users.some(u => u.id === 'demo-provider-2')) {
    out.users.push(s.users.find(u => u.id === 'demo-provider-2'));
    out.courses.push(...s.courses.filter(c => c.owner === 'demo-provider-2'));
  }
  out.reviews = s.reviews.filter(r => out.courses.some(c => c.id === r.courseId));
  return upgrade(out);
}

function load() {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) { const x = JSON.parse(raw); if (x && x.version === 4) return upgrade(x); }
    const old = localStorage.getItem(OLD_STORE);
    if (old) { const x = JSON.parse(old); if (x && x.version === 3) return migrate(x); }
  } catch (e) { console.warn('Could not read saved ActiveMatch data', e); }
  return seed();
}
function replaceState(next) { Object.keys(state).forEach(k => delete state[k]); Object.assign(state, next); }
replaceState(load());
try { if (!localStorage.getItem(STORE)) localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* storage unavailable: app still works for this session */ }

function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); return true; }
  catch (e) { console.error(e); notify(t('storageError'), 'error'); return false; }
}
function resetAll(keepLang = true) { const lang = state.lang, theme = state.theme; replaceState(seed()); if (keepLang) { state.lang = lang; state.theme = theme; } save(); }
Object.assign(AM, { save, replaceState, resetAll, load, seed, STORE });

/* ---------- i18n + formatting ---------- */
const langIdx = () => Math.max(0, LANGS.findIndex(l => l.code === state.lang));
function t(key, vars) {
  const e = AM.T && AM.T[key];
  let s = e ? (e[langIdx()] || e[0]) : (console.warn('missing i18n key', key), key);
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  return s;
}
const tn = (key, n) => t(n === 1 ? key + '_one' : key, { n });
const locale = () => ({ de: 'de-CH', en: 'en-GB' }[state.lang] || state.lang);
const fmtDate = (d, o) => d ? parseYmd(d).toLocaleDateString(locale(), o || { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtLong = d => parseYmd(d).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const endTime = (start, dur) => { if (!isTime(start)) return ''; const [h, m] = start.split(':').map(Number), tot = h * 60 + m + (+dur || 0); return `${pad(Math.floor(tot / 60) % 24)}:${pad(tot % 60)}`; };
const timeRange = c => isTime(c.startTime) ? `${c.startTime}–${endTime(c.startTime, c.duration)}` : '';
const money = n => `CHF ${(+n || 0).toFixed(2)}`;
const priceLabel = c => (+c.price) === 0 ? t('freeOfCharge') : c.priceType === 'lump' ? `${money(c.price)} <small>${t('lump')}</small>` : `${money(c.price)} <small>${t('per')}</small>`;
const isProvider = () => { const u = current(); return !!u && u.role === 'provider'; };
const home = () => isProvider() ? 'manage' : 'home';
const favCount = () => { const u = current(); return u ? state.favorites.filter(f => f.user === u.id).length : 0; };
const PAY = { invoice: 'payStatusInvoice', site: 'payStatusSite', paid: 'payStatusPaid', open: 'payStatusOpen' };
const payLabel = b => t(PAY[b.payment] || 'payStatusSite');
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
Object.assign(AM, { FEE_RATE, feeRateFor, priceParts, unitWithFee, received, isProvider, home, favCount, payLabel, t, tn, locale, fmtDate, fmtLong, endTime, timeRange, money, priceLabel, initials, totalFor });

/* ---------- translated content (courses, provider profiles, category names) ----------
   An object keeps its base text (o.title …) plus o.i18n = { de: { title, description, venue }, en: { … } }.
   tx() returns the text in the current language and falls back to the base text. */
const tx = (o, f) => { if (!o) return ''; const l = o.i18n && o.i18n[state.lang]; return (l && l[f]) || o[f] || ''; };
const txAll = (o, fs) => !o ? '' : [...fs.map(f => o[f] || ''), ...Object.values(o.i18n || {}).flatMap(l => fs.map(f => l[f] || ''))].join(' ');
const catLabel = k => (state.catTr && state.catTr[k] && state.catTr[k][state.lang]) || k;
const catNames = k => [k, ...Object.values((state.catTr || {})[k] || {})].join(' ');
const catLabels = list => (list || []).map(catLabel);
/* editable language tabs for text fields: fields = [{ name, label, rows (textarea) }] */
function i18nTabs(o, fields) {
  const base = (o && o.baseLang) || 'en';
  const val = (code, f) => (o && o.i18n && o.i18n[code] && o.i18n[code][f]) || (o && code === base ? o[f] : '') || '';
  const filled = code => fields.some(f => val(code, f.name));
  return `<div class="i18n-block" data-i18n><div class="lang-tabs" role="tablist">${LANGS.map(l => `<button type="button" class="lang-tab ${l.code === state.lang ? 'on' : ''}" role="tab" aria-selected="${l.code === state.lang}" data-langtab="${l.code}">${esc(l.label)}<span class="dot ${filled(l.code) ? 'ok' : ''}" title="${esc(t('filled'))}"></span></button>`).join('')}</div>
    ${LANGS.map(l => `<div class="lang-pane" data-langpane="${l.code}" ${l.code === state.lang ? '' : 'hidden'}>${fields.map(f => `<div class="mb-3"><label class="form-label" for="f-${f.name}__${l.code}">${esc(f.label)} <span class="muted fw-normal">(${esc(l.short)})</span></label>${f.rows ? `<textarea class="form-control" id="f-${f.name}__${l.code}" name="${f.name}__${l.code}" rows="${f.rows}">${esc(val(l.code, f.name))}</textarea>` : `<input class="form-control" id="f-${f.name}__${l.code}" name="${f.name}__${l.code}" type="text" value="${esc(val(l.code, f.name))}" ${f.max ? `maxlength="${f.max}"` : ''}>`}</div>`).join('')}</div>`).join('')}
    <div class="form-text">${t('translationsHelp')}</div></div>`;
}
/* reads the i18nTabs fields; `required` names must be complete in at least one language. Returns null if not. */
function readI18n(fd, fields, required) {
  const i18n = {};
  LANGS.forEach(l => { const o = {}; fields.forEach(f => { const v = String(fd.get(`${f}__${l.code}`) || '').trim(); if (v) o[f] = v; }); if (Object.keys(o).length) i18n[l.code] = o; });
  const order = [state.lang, ...LANGS.map(l => l.code).filter(c => c !== state.lang)];
  const baseLang = order.find(c => i18n[c] && required.every(f => i18n[c][f])) || (required.length ? null : order.find(c => i18n[c]) || state.lang);
  if (!baseLang) return null;
  const base = {}; fields.forEach(f => { base[f] = (i18n[baseLang] && i18n[baseLang][f]) || (order.map(c => i18n[c] && i18n[c][f]).find(Boolean)) || ''; });
  return { i18n, baseLang, base };
}
/* category/label names per language */
function catTrFields(cats, cls = '', over = {}) {
  if (!cats.length) return '';
  return `<div class="cattr ${cls}">${cats.map(k => `<div class="cattr-row"><span class="cattr-key">${esc(k)}</span>${LANGS.map(l => `<label class="cattr-in"><span class="visually-hidden">${esc(k)} – ${esc(l.label)}</span><span class="cattr-lang" aria-hidden="true">${esc(l.short)}</span><input class="form-control form-control-sm" type="text" data-cattr="${esc(k)}" data-lang="${l.code}" value="${esc(((over[k] || {})[l.code] ?? ((state.catTr || {})[k] || {})[l.code]) || '')}" placeholder="${esc(k)}"></label>`).join('')}</div>`).join('')}</div>`;
}
function readCatTr(root) {
  state.catTr = state.catTr || {};
  AM.$$('[data-cattr]', root).forEach(el => { const k = el.dataset.cattr; state.catTr[k] = state.catTr[k] || {}; const v = el.value.trim(); if (v) state.catTr[k][el.dataset.lang] = v; else delete state.catTr[k][el.dataset.lang]; });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-langtab]'); if (!b) return;
  const blk = b.closest('[data-i18n]'), code = b.dataset.langtab;
  AM.$$('[data-langtab]', blk).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
  AM.$$('[data-langpane]', blk).forEach(x => { x.hidden = x.dataset.langpane !== code; });
});
const collectCatTr = root => { const o = {}; AM.$$('[data-cattr]', root).forEach(el => { (o[el.dataset.cattr] = o[el.dataset.cattr] || {})[el.dataset.lang] = el.value; }); return o; };
Object.assign(AM, { tx, txAll, catLabel, catNames, catLabels, i18nTabs, readI18n, catTrFields, readCatTr, collectCatTr });

/* ---------- price helpers ---------- */
/* a lump sum (whole group) and a price per person are different kinds of price: they are never ranked in one list */
const priceGroup = c => (+c.price) === 0 ? 0 : (c.priceType === 'lump' ? 2 : 1);
const cmpPrice = (a, b, desc) => { const rank = g => desc ? [2, 0, 1][g] : g; return (rank(priceGroup(a)) - rank(priceGroup(b))) || (desc ? b.price - a.price : a.price - b.price); };
const priceRange = (min, max) => {
  const lo = min === '' || min == null || isNaN(+min) ? null : +min, hi = max === '' || max == null || isNaN(+max) ? null : +max;
  /* minimum above maximum is an input error: the range is flagged and not applied */
  return { lo, hi, invalid: lo !== null && hi !== null && lo > hi };
};
const priceInRange = (c, r) => r.invalid || !((r.lo !== null && +c.price < r.lo) || (r.hi !== null && +c.price > r.hi));
Object.assign(AM, { priceGroup, cmpPrice, priceRange, priceInRange });

/* ---------- notifications ---------- */
let noticeTimer;
function notify(msg, type = 'ok') {
  const el = $('#notice'); if (!el) return;
  el.textContent = msg; el.className = type === 'error' ? 'error' : ''; el.hidden = false;
  clearTimeout(noticeTimer); noticeTimer = setTimeout(() => { el.hidden = true; }, 4800);
}
AM.notify = notify;

/* ---------- navigation ---------- */
function go(path) { const h = '#/' + path; if (location.hash === h) AM.render(); else location.hash = h; }
AM.go = go;

/* ---------- domain helpers ---------- */
const current = () => state.users.find(u => u.id === state.current) || null;
const userById = id => state.users.find(u => u.id === id) || null;
const courseById = id => state.courses.find(c => c.id === id) || null;
const providerList = () => state.users.filter(u => u.role === 'provider');
const providerName = id => userById(id)?.name || '—';
const isOwner = c => !!c && !!current() && c.owner === current().id;
const publishedCourses = () => state.courses.filter(c => c.status !== 'draft');
const upcomingDates = c => (c.dates || []).filter(d => d >= today()).sort();
const nextDate = c => upcomingDates(c)[0] || null;
const bookedCount = (courseId, date) => state.bookings.filter(b => b.courseId === courseId && b.status === 'confirmed' && b.dates.includes(date)).reduce((n, b) => n + b.attendees.length, 0);
const freeSpots = (c, date) => date < today() ? 0 : Math.max(0, (+c.capacity || 0) - bookedCount(c.id, date));
/* places booked / available across all upcoming sessions: used by the dashboard text, the badge and the stats */
const bookedPlaces = c => upcomingDates(c).reduce((n, d) => n + bookedCount(c.id, d), 0);
const totalPlaces = c => upcomingDates(c).length * (+c.capacity || 0);
const placesLeftText = (c, d) => t('placesLeftOf', { n: freeSpots(c, d), c: +c.capacity || 0 });
const bookerOf = b => userById(b.user) || (b.guest ? { name: b.guest.name, email: b.guest.email || '', phone: b.guest.phone || '', guest: true } : null);
const bookingTitle = b => { const c = courseById(b.courseId); return c ? tx(c, 'title') : b.title; };
const bookableDates = c => upcomingDates(c).filter(d => freeSpots(c, d) > 0);
const nextBookable = c => bookableDates(c)[0] || null;
const courseBookings = (courseId, status = 'confirmed') => state.bookings.filter(b => b.courseId === courseId && (!status || b.status === status));
const bookingNext = b => { const up = b.dates.filter(d => d >= today()).sort(); return up[0] || [...b.dates].sort().pop(); };
const bookingIsPast = b => b.dates.every(d => d < today());
const canCancel = b => b.status === 'confirmed' && b.dates.some(d => d >= today());
const reviewsFor = courseId => state.reviews.filter(r => r.courseId === courseId);
const ratingOf = courseId => { const r = reviewsFor(courseId); return { n: r.length, avg: r.length ? r.reduce((s, x) => s + x.rating, 0) / r.length : 0 }; };
const providerRating = id => { const ids = state.courses.filter(c => c.owner === id).map(c => c.id); const r = state.reviews.filter(x => ids.includes(x.courseId)); return { n: r.length, avg: r.length ? r.reduce((s, x) => s + x.rating, 0) / r.length : 0 }; };
const isFav = (type, id) => { const u = current(); return !!u && state.favorites.some(f => f.user === u.id && f.type === type && f.id === id); };
const toggleFav = (type, id) => { const u = current(); const i = state.favorites.findIndex(f => f.user === u.id && f.type === type && f.id === id); if (i >= 0) state.favorites.splice(i, 1); else state.favorites.push({ user: u.id, type, id }); save(); return i < 0; };
const canReview = c => { const u = current(); if (!u || u.role === 'provider') return false; return state.bookings.some(b => b.courseId === c.id && b.user === u.id && b.status === 'confirmed' && b.dates.some(d => d < today())); };
const allCategories = () => uniq(publishedCourses().flatMap(c => c.categories || [])).sort((a, b) => catLabel(a).localeCompare(catLabel(b), state.lang));
Object.assign(AM, { bookedPlaces, totalPlaces, placesLeftText, bookerOf, bookingTitle, current, userById, courseById, providerList, providerName, isOwner, publishedCourses, upcomingDates, nextDate, bookedCount, freeSpots, bookableDates, nextBookable, courseBookings, bookingNext, bookingIsPast, canCancel, reviewsFor, ratingOf, providerRating, isFav, toggleFav, canReview, allCategories });

/* ---------- recommendations ("you might like") ---------- */
function interestProfile() {
  const u = current(), cats = {}, provs = {};
  if (!u) return { cats, provs };
  const bump = (o, k, n) => { o[k] = (o[k] || 0) + n; };
  state.favorites.filter(f => f.user === u.id).forEach(f => {
    if (f.type === 'course') { const c = courseById(f.id); if (c) { (c.categories || []).forEach(x => bump(cats, x, 2)); bump(provs, c.owner, 1); } }
    else { const p = userById(f.id); if (p) { (p.activities || []).forEach(x => bump(cats, x, 1.5)); bump(provs, p.id, 2.5); } }
  });
  state.bookings.filter(b => b.user === u.id).forEach(b => { const c = courseById(b.courseId); if (c) { (c.categories || []).forEach(x => bump(cats, x, 1.5)); bump(provs, c.owner, 1); } });
  return { cats, provs };
}
function courseScore(c, prof) {
  let s = 0;
  (c.categories || []).forEach(x => { s += Math.min(prof.cats[x] || 0, 4); });
  s += Math.min(prof.provs[c.owner] || 0, 3);
  const r = ratingOf(c.id); s += r.n ? r.avg * .6 : .8;
  const nd = nextDate(c); if (nd) { const days = (parseYmd(nd) - parseYmd(today())) / 864e5; if (days <= 14) s += 1; }
  if (!nextBookable(c)) s -= 4;
  const u = current(); if (u && state.bookings.some(b => b.user === u.id && b.courseId === c.id && b.status === 'confirmed' && !bookingIsPast(b))) s -= 2;
  return s;
}
function providerScore(p, prof) {
  let s = Math.min(prof.provs[p.id] || 0, 4);
  (p.activities || []).forEach(x => { s += Math.min(prof.cats[x] || 0, 3) * .6; });
  const r = providerRating(p.id); s += r.n ? r.avg * .6 : .5;
  return s;
}
Object.assign(AM, { interestProfile, courseScore, providerScore });

/* ---------- images ---------- */
/* placeholder covers: small hand-drawn style landscapes (sky, sun, two hills, a few firs), colours from the theme */
const COVERS = [['#d5e7db', '#f0b429', '#9ccab0', '#3f7a5f', '#245240'], ['#d9e8f2', '#f7c85a', '#96bdd6', '#3d7298', '#264e6c'], ['#f4e6d3', '#ec8a3b', '#dcae8c', '#a8654a', '#6e3f2f'], ['#efdde6', '#f0b429', '#cf9bb2', '#93405f', '#5f2a41'], ['#eaf0cf', '#f2a93a', '#b3cc72', '#628f33', '#3d5f1e']];
function cover(seedStr) {
  const h = hash(seedStr), [sky, sun, far, near, fir] = COVERS[h % COVERS.length];
  const sx = 50 + (h >> 2) % 210, sy = 42 + (h >> 5) % 34, f1 = 100 + (h >> 3) % 40, f2 = 128 + (h >> 6) % 34;
  const tree = (x, y, k) => `<path d='M${x} ${y - 30 * k}l${9 * k} ${30 * k}h-${18 * k}z M${x} ${y - 18 * k}l${12 * k} ${24 * k}h-${24 * k}z' fill='${fir}'/>`;
  const tx = 30 + (h >> 4) % 220;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 320 200' preserveAspectRatio='xMidYMid slice'><rect width='320' height='200' fill='${sky}'/><circle cx='${sx}' cy='${sy}' r='24' fill='${sun}'/><path d='M0 ${f1} C70 ${f1 - 38} 130 ${f1 - 30} 190 ${f1 - 6} S290 ${f1 - 40} 320 ${f1 - 12} V200 H0Z' fill='${far}'/><path d='M0 ${f2 + 30} C80 ${f2 - 6} 170 ${f2 + 8} 240 ${f2 + 20} S300 ${f2 + 8} 320 ${f2 + 14} V200 H0Z' fill='${near}'/>${tree(tx, f2 + 36, 1)}${tree(tx + 26, f2 + 40, .75)}${tree(tx - 24, f2 + 40, .6)}</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
/* stock photos (static/img) used whenever a course or provider has no uploaded pictures */
const IMG = 'static/img/';
const DEMO_PHOTOS = { c1: 'c1', c2: 'c2', c3: 'c3', c4: 'c4', c5: 'c5', c6: 'c6', c7: 'c7', c8: 'c8', c9: 'c9', c10: 'c10', 'demo-provider': 'provider-1', 'demo-provider-2': 'provider-2' };
const CAT_PHOTOS = { movement: 'movement', bewegung: 'movement', sport: 'movement', 'creative workshops': 'creative', 'kreativ-workshops': 'creative', 'kreative workshops': 'creative', kreativ: 'creative', creative: 'creative', arts: 'arts', art: 'arts', kunst: 'arts', music: 'music', musik: 'music', social: 'social', geselligkeit: 'social', soziales: 'social', gemeinschaft: 'social', health: 'health', gesundheit: 'health', mind: 'mind', geist: 'mind', digital: 'digital', nature: 'nature', natur: 'nature', dance: 'dance', tanz: 'dance', tanzen: 'dance' };
const photoKey = cat => CAT_PHOTOS[String(cat || '').trim().toLowerCase()] || Object.values((state.catTr || {})[cat] || {}).map(x => CAT_PHOTOS[String(x).trim().toLowerCase()]).find(Boolean);
const categoryPhoto = cat => IMG + 'cat-' + (photoKey(cat) || 'default') + '.jpg';
function stockPhoto(o) {
  if (DEMO_PHOTOS[o.id]) return IMG + DEMO_PHOTOS[o.id] + '.jpg';
  const cats = o.categories || o.activities || [];
  return categoryPhoto(cats.find(photoKey) || cats[0]);
}
const imagesOf = o => (o.images && o.images.length) ? o.images : [stockPhoto(o)];
const coverOf = o => imagesOf(o)[0];
const MAX_IMAGES = 6;
function readImage(file, max = 1100, quality = .8) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error(t('imageNotImage', { name: file.name })));
    if (file.size > 15 * 1024 * 1024) return reject(new Error(t('imageTooBig', { name: file.name })));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url); resolve(cv.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(t('imageNotImage', { name: file.name }))); };
    img.src = url;
  });
}
const validImg = s => typeof s === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(s);
Object.assign(AM, { cover, categoryPhoto, imagesOf, coverOf, readImage, validImg, MAX_IMAGES });

/* ---------- files ---------- */
function download(name, mime, text) { const blob = new Blob([text], { type: mime }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 500); }
const csv = rows => '\ufeff' + rows.map(r => r.map(v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
function icsEscape(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function fold(line) { const out = []; while (line.length > 73) { out.push(line.slice(0, 73)); line = ' ' + line.slice(73); } out.push(line); return out.join('\r\n'); }
function icsFor(list, onlyUpcoming = false) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ActiveMatch//Browser edition//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  list.filter(b => b.status === 'confirmed').forEach(b => b.dates.filter(d => !onlyUpcoming || d >= today()).forEach(d => {
    const st = isTime(b.startTime) ? b.startTime : '10:00', en = endTime(st, b.duration || 60), day = d.replace(/-/g, '');
    L.push('BEGIN:VEVENT', `UID:${b.ref}-${d}@activematch`, `DTSTAMP:${stamp}`, `DTSTART:${day}T${st.replace(':', '')}00`, `DTEND:${day}T${en.replace(':', '')}00`,
      fold('SUMMARY:' + icsEscape(b.title)), fold('LOCATION:' + icsEscape([b.venue, b.location].filter(Boolean).join(', '))),
      fold('DESCRIPTION:' + icsEscape(`${t('reference')}: ${b.ref}\n${t('bookingPeople')}: ${b.attendees.join(', ')}`)), 'END:VEVENT');
  }));
  L.push('END:VCALENDAR'); return L.join('\r\n');
}
Object.assign(AM, { download, csv, icsFor });

/* ---------- shared UI components ---------- */
const pageHead = (title, sub = '', right = '') => `<div class="page-head"><div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${right ? `<div class="head-actions">${right}</div>` : ''}</div>`;
const panel = (inner, cls = '') => `<section class="panel ${cls}">${inner}</section>`;
const empty = (msg, icon = 'search', action = '') => `<div class="empty">${ic(icon)}<p class="mb-${action ? 2 : 0}">${esc(msg)}</p>${action}</div>`;
const tags = list => (list && list.length) ? `<div class="tagline">${list.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : '';
const stars = (avg, n, showNum = true) => {
  if (!n) return `<span class="rating muted">${t('noRatings')}</span>`;
  const full = Math.round(avg);
  return `<span class="rating" title="${avg.toFixed(1)} / 5"><span class="stars" aria-hidden="true">${'★'.repeat(full)}<span class="off">${'★'.repeat(5 - full)}</span></span> ${showNum ? `<span class="num">${avg.toFixed(1)}</span> <span class="muted">(${n})</span>` : ''}<span class="visually-hidden">${t('ratingOutOf', { avg: avg.toFixed(1) })}</span></span>`;
};
const favInner = (on, labeled) => ic('heart', on ? 'filled' : '') + ` <span class="lbl${labeled ? '' : ' pill-lbl'}">${t(on ? 'favSaved' : 'favSave')}</span>`;
const favBtn = (type, id, cls = '', labeled = false) => {
  if (isProvider()) return '';   /* providers manage courses, they do not save them */
  const on = isFav(type, id), label = on ? t('removeFavourite') : t('addFavourite');
  const btn = `<button type="button" class="${labeled ? 'btn btn-outline-secondary fav-labeled' : 'fav-btn'} ${on ? 'on' : ''}" data-act="fav" data-type="${type}" data-id="${esc(id)}" aria-pressed="${on}" aria-label="${esc(label)}" title="${esc(label)}">${favInner(on, labeled)}</button>`;
  return labeled ? btn : `<span class="fav-form ${cls}">${btn}</span>`;
};
function availability(c) {
  const nb = nextBookable(c);
  if (!upcomingDates(c).length) return `<span class="avail full">${t('ended')}</span>`;
  if (!nb) return `<span class="avail full">${t('fullyBooked')}</span>`;
  const f = freeSpots(c, nb);
  return `<span class="avail ${f <= 3 ? 'low' : ''}">${placesLeftText(c, nb)}</span>`;
}
const stamp = d => `<span class="datestamp" aria-hidden="true"><b>${parseYmd(d).getDate()}</b><span>${esc(parseYmd(d).toLocaleDateString(locale(), { month: 'short' }).replace('.', ''))}</span></span>`;
function courseCard(c) {
  const nb = nextBookable(c) || nextDate(c), r = ratingOf(c.id), href = `#/course/${esc(c.id)}`;
  return `<article class="course" data-course="${esc(c.id)}">
    <img class="cover" loading="lazy" src="${esc(coverOf(c))}" alt="">
    ${nb ? stamp(nb) : ''}
    ${(c.images || []).length > 1 ? `<span class="img-count">${ic('image')} ${c.images.length}</span>` : ''}
    ${favBtn('course', c.id)}
    <div class="course-body">
      <div class="course-cat">${esc(catLabels(c.categories).join(' · '))}${c.accessible ? ` <span class="acc" title="${esc(t('accessible'))}">${ic('accessible')}</span>` : ''}</div>
      <h3 class="course-title"><a href="${href}">${esc(tx(c, 'title'))}</a></h3>
      <div class="meta">${ic('pin')}<span>${esc(c.location)}</span><span class="more"><a href="#/provider/${esc(c.owner)}">${esc(providerName(c.owner))}</a></span></div>
      <div class="meta">${ic('calendar')}<span>${nb ? `${esc(fmtDate(nb, { weekday: 'short', day: 'numeric', month: 'short' }))}${c.startTime ? ' · ' + esc(c.startTime) : ''}` : '—'}</span>${upcomingDates(c).length > 1 ? `<span class="more">${tn('moreDates', upcomingDates(c).length - 1)}</span>` : ''}</div>
      <div class="meta">${stars(r.avg, r.n)}</div>
      <div class="course-foot"><span class="price">${priceLabel(c)}</span>${availability(c)}</div>
    </div></article>`;
}
function providerCard(p) {
  const r = providerRating(p.id), n = publishedCourses().filter(c => c.owner === p.id && upcomingDates(c).length).length;
  return `<article class="course provider-card" data-provider="${esc(p.id)}">
    <img class="cover" loading="lazy" src="${esc(coverOf(p))}" alt="">
    ${favBtn('provider', p.id)}
    <div class="course-body">
      <div class="course-cat">${esc(t('provider'))}</div>
      <h3 class="course-title"><a href="#/provider/${esc(p.id)}">${esc(p.name)}</a></h3>
      <div class="meta">${ic('pin')}<span>${esc(p.address || '—')}</span></div>
      ${tags(catLabels((p.activities || []).slice(0, 4)))}
      <div class="meta">${stars(r.avg, r.n)}</div>
      <div class="course-foot"><span class="avail">${tn('nUpcomingCourses', n)}</span><a class="btn btn-sm btn-outline-secondary stretched-over" href="#/provider/${esc(p.id)}">${t('viewProfile')}</a></div>
    </div></article>`;
}
function pagination(key, page, total, size) {
  const pages = Math.ceil(total / size); if (pages <= 1) return '';
  const nums = []; const add = n => nums.push(n);
  if (pages <= 7) for (let i = 1; i <= pages; i++) add(i);
  else { add(1); if (page > 3) add('…'); for (let i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i++) add(i); if (page < pages - 2) add('…'); add(pages); }
  const btn = (label, n, dis, active, aria) => `<li class="page-item ${dis ? 'disabled' : ''} ${active ? 'active' : ''}"><button type="button" class="page-link" data-pg="${key}" data-page="${n}" ${dis ? 'disabled' : ''} ${active ? 'aria-current="page"' : ''} ${aria ? `aria-label="${esc(aria)}"` : ''}>${label}</button></li>`;
  return `<nav class="pager" aria-label="${esc(t('pagination'))}"><ul class="pagination justify-content-center flex-wrap">${btn(ic('left'), page - 1, page <= 1, false, t('previous'))}${nums.map(n => n === '…' ? '<li class="page-item disabled"><span class="page-link">…</span></li>' : btn(n, n, false, n === page)).join('')}${btn(ic('right'), page + 1, page >= pages, false, t('next'))}</ul></nav>`;
}
const slice = (arr, page, size) => arr.slice((page - 1) * size, page * size);
const clampPage = (page, total, size) => Math.min(Math.max(1, page), Math.max(1, Math.ceil(total / size)));
/* collapsible filter/sort panel: always open on desktop, collapsed behind a button on small screens */
function filterPanel(id, inner, activeCount, cls = '', lead = '') {
  return `<div class="filter-wrap ${cls}">${lead ? `<div class="filter-lead">${lead}</div>` : ''}<button type="button" class="btn btn-outline-secondary filter-toggle d-lg-none w-100" data-bs-toggle="collapse" data-bs-target="#${id}" aria-expanded="false" aria-controls="${id}">${ic('filter')}<span>${t('filtersAndSort')}</span>${activeCount ? `<span class="count-pill">${activeCount}</span>` : ''}<span class="ms-auto">${ic('down')}</span></button><div class="collapse d-lg-block filter-body" id="${id}">${inner}</div></div>`;
}
Object.assign(AM, { pageHead, panel, empty, tags, stars, favBtn, availability, courseCard, providerCard, pagination, slice, clampPage, filterPanel });

/* ---------- field helpers for forms ---------- */
const field = (label, name, value = '', type = 'text', req = false, extra = '') => `<div class="mb-3"><label class="form-label" for="f-${esc(name)}">${esc(label)}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label><input class="form-control" id="f-${esc(name)}" name="${esc(name)}" type="${type}" value="${esc(value)}" ${req ? 'required' : ''} ${extra}></div>`;
const area = (label, name, value = '', req = false, rows = 4) => `<div class="mb-3"><label class="form-label" for="f-${esc(name)}">${esc(label)}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label><textarea class="form-control" id="f-${esc(name)}" name="${esc(name)}" rows="${rows}" ${req ? 'required' : ''}>${esc(value)}</textarea></div>`;
const sel = (label, name, opts, value = '', extra = '') => `<div class="mb-3"><label class="form-label" for="f-${esc(name)}">${esc(label)}</label><select class="form-select" id="f-${esc(name)}" name="${esc(name)}" ${extra}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
/* filter-bar variants carry data-f so the generic reader can pick values up */
const fSel = (label, key, opts, value = '') => `<div class="fgroup"><label class="form-label" for="ff-${key}">${esc(label)}</label><select class="form-select" id="ff-${key}" data-f="${key}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
const fIn = (label, key, value = '', type = 'text', extra = '') => `<div class="fgroup"><label class="form-label" for="ff-${key}">${esc(label)}</label><input class="form-control" id="ff-${key}" data-f="${key}" type="${type}" value="${esc(value)}" ${extra}></div>`;
const fCheck = (label, key, on) => `<label class="form-check" for="ff-${key}"><input class="form-check-input" type="checkbox" id="ff-${key}" data-f="${key}" ${on ? 'checked' : ''}><span class="form-check-label">${label}</span></label>`;
const readFilters = root => { const o = {}; $$('[data-f]', root).forEach(el => { o[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; }); return o; };
Object.assign(AM, { field, area, sel, fSel, fIn, fCheck, readFilters });

/* ---------- global click handling: favourites ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="fav"]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (!current()) { notify(t('favLogin')); AM.returnTo = location.hash; go('login'); return; }
  const on = toggleFav(b.dataset.type, b.dataset.id);
  $$(`[data-act="fav"][data-type="${b.dataset.type}"][data-id="${CSS.escape(b.dataset.id)}"]`).forEach(x => {
    x.classList.toggle('on', on); x.setAttribute('aria-pressed', on);
    const l = on ? t('removeFavourite') : t('addFavourite'); x.title = l; x.setAttribute('aria-label', l);
    x.innerHTML = favInner(on, x.classList.contains('fav-labeled'));
    if (on) { x.classList.remove('pop'); void x.offsetWidth; x.classList.add('pop'); }
  });
  notify(on ? t('favAdded') : t('favRemoved'));
  AM.refreshNav && AM.refreshNav();
  document.dispatchEvent(new CustomEvent('am:favs'));
});

/* ---------- cross-tab sync ---------- */
window.addEventListener('storage', e => { if (e.key === STORE && e.newValue) { try { replaceState(JSON.parse(e.newValue)); AM.render && AM.render(); } catch (_) { } } });
})();
