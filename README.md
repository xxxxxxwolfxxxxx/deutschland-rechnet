# Deutschland rechnet

Rechnerportal mit 75 Rechnern in 8 Themenbereichen: Geld und Steuern, Wohnen, Energie, Auto, Familie, Gesundheit, Versicherungen und Boot.

**Live:** <https://deutschland-rechnet.de>

## Was drin ist

- Rechner als Astro-Seiten unter `src/pages/<Themenbereich>/`, zum Beispiel Brutto-Netto, Einkommensteuer, Elterngeld, Grunderwerbsteuer, Kfz-Steuer, ETF-Sparplan, BMI
- Die Rechenlogik der Rechner wird mit Vitest getestet (rund 80 Testdateien unter `tests/`)
- Ratgeber-Artikel und Kategorien in `src/content/` und `src/data/`
- Sitemap mit dem echten Commit-Datum je Seite als `lastmod`; Seiten mit `noindex` bleiben draußen (`src/data/noindex.mjs`)

## Tech-Stack

Astro 6 (statische Ausgabe) · JavaScript/TypeScript · Vitest · GitHub Actions (Build + Test) · Netlify

## Lokal starten

```bash
npm install
npm run dev        # Entwicklungsserver
npm run build      # statischer Build nach dist/, dazu llms.txt und netlify/generiert/
npm test           # Vitest; die Tests der Ergebnis-Links brauchen einen vorherigen Build
npm run preview
```

Die CI (`.github/workflows/deploy.yml`) führt bei jedem Push auf `main` `npm ci`, `npm run build` und `npm test` mit Node 22 aus.

## Ergebnis-Links (Rechner per Link bedienen)

Ein Link mit Werten liefert das Ergebnis direkt im HTML, auch ohne JavaScript beim Abrufer:

```
https://deutschland-rechnet.de/auto/km-kostenrechner/?annualKm=20000&consumption=6,5&fuelPrice=1,79
```

- `netlify/edge-functions/ergebnis-weiche.js` leitet nur Aufrufe mit bekannten Rechenwerten an `netlify/functions/ergebnis.mjs`. Alles andere bleibt statisch, auch mit `utm_source`.
- Die Function führt das vorhandene Seitenskript in einem DOM-Emulator (linkedom) aus. Es gibt keine zweite Rechenlogik.
- Pflichtangaben und Beispiele stehen in `src/data/rechner-links.mjs`. Daraus entstehen beim Build die Anleitung je Rechner und `/llms.txt`; fehlt ein Rechner, bricht der Build ab. Im Entwicklungsserver erscheint die Anleitung nicht.
- `node werkzeuge/ki-links/browser-vergleich.mjs <Chrome-Pfad> [Basisadresse]` vergleicht alle Rechner in echtem Chrome mit der Bedienung von Hand.

## Fachdaten und Quellen

Steuer- und Sozialrechner stützen sich auf die jeweiligen Gesetzestexte (zum Beispiel EStG, etwa § 32a). Die Paragrafen stehen bei den einzelnen Rechnern im Code und auf der Seite.
Kostenwerte aus Drittquellen sind mit Quelle und Stand angegeben, etwa die ADAC Autokostenübersicht bei den Autorechnern.

Die Ergebnisse sind Orientierungswerte und keine Steuer-, Rechts- oder Anlageberatung. Zahlen ändern sich mit der Gesetzeslage; maßgeblich sind die Angaben der Behörden.

## Lizenz

Es ist keine Lizenz hinterlegt. Der Quellcode steht zur Ansicht; ohne ausdrückliche Lizenz sind Nutzung und Weitergabe nicht erlaubt.
