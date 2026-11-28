# ActiveMatch — GitHub Pages edition

Rein browserbasierte Kursplattform (HTML, CSS, JavaScript, lokales Bootstrap). Kein Backend, kein Build-Schritt, keine externen Abhängigkeiten.

## Auf GitHub Pages veröffentlichen
1. Den Inhalt dieses Ordners (`index.html`, `static/`, `README.md`) ins Root eines Repositories laden.
2. **Settings → Pages → Deploy from a branch** → `main` und `/ (root)`.
3. Die URL öffnen. Navigation per Hash (`#/…`) und relative Pfade, funktioniert auch auf Projekt-Subpfaden.

## Demo-Konten (Passwort `demo1234`)
- `provider@activematch.demo` – Anbieter 1 (Lebensfreude Aktiv GmbH)
- `provider2@activematch.demo` – Anbieter 2 (Atelier Zürichsee)
- `participant@activematch.demo` – Teilnehmerin
- `coordinator@activematch.demo` – Altersheim-Koordinator

## Funktionsumfang
**Suche** – Umschalter «Kurse | Anbieter» (Kurse zuerst), «Nur barrierefrei» direkt unter der Suchzeile, Preismodell-Filter (pro Person / Pauschale; Preissortierung mischt die beiden nicht), vertauschter Preisbereich wird erkannt und mit Hinweis korrigiert. Ohne Suche/Filter: personalisierte Vorschläge (Favoriten, Buchungen, Bewertungen, Termine). Pagination, Filter (Kategorie, Anbieter, Ort, Preis, Datum, freie Plätze, Bewertung, barrierefrei, **nur Favoriten**), Sortierung, Filter-Chips. Auf Mobile sind Filter und Sortierung einklappbar.
**Favoriten** – Herz auf Kurs- und Anbieterkarten sowie Detailseiten.
**Kurse** – mehrere Bilder (automatisch verkleinert, Titelbild wählbar), Galerie, Uhrzeit/Dauer, Ort/Adresse, Barrierefreiheit, Entwurf/Veröffentlicht, wöchentliche Terminserien, Bewertungen (nach besuchtem Termin), Link kopieren, Termine als `.ics`.
**Buchungen** – Liste/Kalender-Umschalter (Kalender auch leer sichtbar), Suche, Filter, Sortierung, Pagination, Detailseite mit Referenznummer, Stornierung, `.ics`-Export, Druck, CSV-Export (Anbieter), Badge für neue Buchungen.
**Kurse verwalten** – Kennzahlen, Suche, Filter (Status, Zeitraum, Kategorie, Ort, Preis, Auslastung), Sortierung, Pagination, Duplizieren, Veröffentlichen/Zurückziehen, Löschen (storniert aktive Buchungen), Teilnehmerliste pro Termin mit CSV/Druck, JSON-Import/Export.
**Einstellungen** – Konto- **und** Anbieterprofil an einer Stelle (Zahnrad-Icon in der Navbar), Passwort ändern, eigene Daten herunterladen, Konto löschen, Gesamt-Backup/Wiederherstellung, Speicheranzeige.
**Navigation** – Mobile: Sprache, Hell/Dunkel (Mond/Sonne), Einstellungen und Abmelden im Hamburger-Menü. Zweisprachig (EN/DE), Dark Mode folgt dem System, Tastatur-/Screenreader-Basics.

## Gästebuchung und Telefon
Ohne Konto kann man als Gast buchen (Name + Telefonnummer, bis 4 Personen). Die Buchungsseite ist über ihren Link erreichbar und erlaubt Stornierung. Anbieter hinterlegen unter *Einstellungen* eine Telefonnummer und Telefonzeiten; beides erscheint im Buchungsfeld («Lieber telefonisch buchen?»).

## Übersetzungen
- Kurse (Titel, Beschreibung, Ort/Adresse) und Anbieterbeschreibung haben Sprach-Tabs in den Formularen. Fehlt eine Sprache, wird die andere angezeigt.
- Kategorien: Namen pro Sprache im Kursformular, unter *Kurse verwalten → Kategorienamen* und bei den Aktivitäten im Anbieterprofil.
- Neue Oberflächensprache: in `core.js` zu `LANGS` hinzufügen und in `i18n.js` jedem Eintrag einen weiteren Text anhängen.

## Studentisches Projekt
- Banner auf jeder Seite (EN/DE): studentisches Hochschulprojekt, nur Demonstration, keine echte Buchungsplattform, keine echten Buchungen oder Zahlungen.
- AGB, Datenschutz und Impressum beschreiben das Projekt als studentische Demo (ohne Namen/Hochschule). Hinweise zusätzlich im Buchungsformular, auf der Buchungsbestätigung, bei der Registrierung und auf der Zahlungsseite.
- Seite «Bildnachweise» (`#/credits`) mit allen Fotos, Quellen und dem Hinweis, dass die abgebildeten Personen nichts mit dem Projekt zu tun haben.

## Design (warm) & Fotos
- **Startseite** (`#/home`, `static/js/home.js`): Willkommensbereich mit Foto und Suche, Hinweis «Barrierefreie Kurse» (öffnet die Suche mit «Nur barrierefrei»), Kategorien mit Fotos, kommende Kurse, «So funktioniert es», Zielgruppen. Anbieter landen weiterhin direkt auf ihrem Dashboard.
- **Farben** in `static/warm.css` (wird nach `theme.css` geladen): Terrakotta, Honig, Salbeigrün auf Creme – hell, dunkel und hoher Kontrast. Schrift (Figtree), Logo und alle Darstellungs-Einstellungen bleiben aus `theme.css`.
- **Fotos** in `static/img/` (Unsplash, frei nutzbar unter der Unsplash-Lizenz, Quellen in `static/img/CREDITS.md`). Kurse/Anbieter ohne eigene Bilder zeigen automatisch ein Foto passend zur Kategorie.
- Bildnachweise: `#/credits`. Direktlinks in die Suche: `#/search?cat=Music`, `#/search?q=yoga`, `#/search?acc=1`.

## Grenzen (ohne Backend)
- Alle Daten liegen im `localStorage` dieses Browsers (`activematch.v4`; Daten der Vorversion `v3` werden automatisch übernommen). Sie werden nicht mit anderen Geräten/Besuchern geteilt. Bitte regelmässig **Einstellungen → Vollständige Sicherung** nutzen.
- Keine echte Authentifizierung: Passwörter liegen im Klartext lokal im Browser. Nur Demo-Passwörter verwenden.
- Keine Zahlungen, keine E-Mail-Bestätigungen, kein Passwort-Reset, keine gemeinsame Kapazität über mehrere Besucher. Kontakt zum Anbieter läuft über `mailto:`.
- Bilder werden auf max. 1100 px verkleinert (JPEG); Browser-Speicherlimit (~5 MB) gilt trotzdem, max. 6 Bilder pro Kurs/Profil.
- Rechtstexte sind Vorlagen und müssen vor produktivem Einsatz geprüft und ergänzt werden (Impressum-Platzhalter).

## Struktur
`static/js/`: `i18n.js` (Texte EN/DE), `core.js` (Daten, Hilfsfunktionen, Komponenten), `search.js`, `home.js`, `course.js`, `bookings.js`, `manage.js`, `account.js`, `app.js` (Navigation, Router). `static/app.css` (Design-System), `static/ui.css` (Seitenkomponenten), `static/theme.css` (Grundfarben, Textgrösse/Kontrast, Schrift [Figtree, lokal in `static/fonts/`], Hero – hier das Aussehen anpassen: Variablen oben in der Datei).

## Neu in dieser Version
- **Merkliste:** Herz-Schaltfläche mit Text («Merken»/«Gemerkt»), Hinweis-Meldung, Zähler im Menü und eigene Seite «Gemerkt».
- **Rollen:** Anbieter sehen keine Empfehlungen oder Suche, sondern ein Dashboard (nächste Termine, neueste Buchungen, Erklärung der Zahlen).
- **Zahlung:** Monatsrechnung (Standard für Mitglieder), Bezahlung beim Kurs (Gäste) oder Online-Zahlung als Platzhalter mit «Überspringen». Seite «Zahlung & Gebühren» (`#/costs`) erklärt Modell und Gebühren (beispielhaft, 15 % Buchungsgebühr, die Heime tragen; Anbieter zahlen nichts).
- **Darstellung:** Schriftgrösse (Normal/Gross/Sehr gross), hoher Kontrast und mehr Abstand – über das «AA»-Symbol, die Einstellungen oder `#/display`. Wird getrennt von den App-Daten gespeichert.
- **Prototyp-Hinweis** oben auf jeder Seite; Demo-Konten sind als reine Testkonten gekennzeichnet.
- **Buchungsgebühr:** 15 % (in `core.js`, `FEE_RATE`) nur bei Buchungen über Heim-Konten. Sie ist im angezeigten Preis enthalten, auf jeder Buchung ausgewiesen und wird den Anbietern nicht abgezogen. Private Teilnehmende und Gäste zahlen keine Gebühr.
