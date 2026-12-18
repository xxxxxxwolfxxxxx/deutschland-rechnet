# KI-Bedienbarkeit: Ergebnisse per Link (freigegeben von Wolf, 18.12.2026)

**Ziel:** Ein Link wie `/auto/km-kostenrechner/?annualKm=20000&consumption=6,5&fuelPrice=1,75`
liefert das Ergebnis im ausgelieferten HTML. Im Browser sind dieselben Felder vorausgefüllt.

**Nicht-Ziele:** JSON-API, MCP-Server, Umbau von Titles, Schema oder Sitemap.

## Geprüfte Wege
- **Function führt das Seitenskript im DOM-Emulator aus (gewählt).** Keine doppelte Logik.
  Versuch: linkedom 75/75 gleich Chrome, Median 7 ms je Seite.
- Function ruft nur die Module auf: Ausgabe wäre für 75 Seiten nachzubauen, und vier
  Rechner haben ihre Logik nur in der Seite.
- Edge Function rechnet selbst: 50 ms CPU-Grenze, BAföG braucht rund 280 ms.
- `netlify.toml` mit Query-Bedingungen: Regeln passen nur bei exakt gleichen Parametern.

## Aufbau
1. `src/data/rechner-links.mjs`: je Rechner Pflichtangaben und Beispiel. Alles andere
   (Labels, Grenzen, Auswahlwerte) liest der Build aus dem fertigen HTML.
2. `werkzeuge/ki-links/`: Astro-Integration. Sie setzt nach dem Build die Anleitung in jede
   Rechnerseite ein, schreibt `dist/llms.txt` und bündelt Seite, Felder und Skript nach
   `netlify/generiert/` (nicht eingecheckt).
3. `netlify/edge-functions/ergebnis-weiche.js`: läuft vor dem Cache. Nur Aufrufe mit einem
   bekannten Feld gehen an die Function, alle anderen bleiben statisch.
4. `netlify/functions/ergebnis.mjs`: prüft, rechnet, antwortet mit `no-store`.
5. `public/scripts/link-werte.js`: prüft und setzt Werte, auf dem Server und im Browser.

## Regeln
- Fehlende Pflichtangabe oder ungültiger Wert: Meldung, kein Ergebnis.
- Nicht genannte Felder stehen mit ihrem Wert als „Annahme“ im Ergebnis.
- Auswahlfelder zuerst setzen: Auf vier Seiten ändern sie andere Felder.
- `3.300` und `3,300` sind mehrdeutig und werden abgelehnt.
- Ergebnis-Links laden kein AdSense-Skript, weil die Adresse persönliche Werte enthält.
- Die Function protokolliert keine Eingaben.
