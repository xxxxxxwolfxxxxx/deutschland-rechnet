// Braucht einen aktuellen Build: netlify/generiert/ und dist/ entstehen dort.
import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, test } from 'vitest';
import { RECHNER_LINKS } from '../../src/data/rechner-links.mjs';

const WURZEL = new URL('../../', import.meta.url);
if (!existsSync(new URL('netlify/generiert/seiten.mjs', WURZEL))) throw new Error('Erst „npm run build“ ausführen.');

const { default: ergebnis } = await import('../../netlify/functions/ergebnis.mjs');
const { default: weiche } = await import('../../netlify/edge-functions/ergebnis-weiche.js');
const { parseHTML } = await import('../../netlify/lib/dom.mjs');
const { beispielQuery } = await import('../../werkzeuge/ki-links/texte.mjs');

const SITE = 'https://deutschland-rechnet.de';
const KM = '/auto/km-kostenrechner/';
const KM_WERTE = 'annualKm=20000&consumption=6,5&fuelPrice=1.80';

/** Wie auf Netlify: erst die Weiche, dann die Function. */
async function rufe(adresse) {
  const ziel = weiche(new Request(SITE + adresse));
  if (!ziel) return null;
  const antwort = await ergebnis(new Request(ziel));
  const html = await antwort.text();
  return { antwort, html, document: parseHTML(html).document };
}
const kasten = (document) => document.getElementById('link-ergebnis').textContent;

describe.each(Object.entries(RECHNER_LINKS))('%s', (pfad, angaben) => {
  let seite;
  beforeAll(async () => { seite = await rufe(`/${pfad}/?${beispielQuery(angaben)}`); });

  test('Beispiel-Link liefert ein Ergebnis', () => {
    expect(seite.antwort.status).toBe(200);
    expect(kasten(seite.document)).toContain('Ergebnis zu diesem Link');
    expect(kasten(seite.document)).not.toContain('Hier ohne Einfluss');
    // outerHTML statt Text: Auch Diagramm-Koordinaten dürfen nicht NaN sein.
    const main = seite.document.querySelector('main');
    main.querySelectorAll('script').forEach((e) => e.remove());
    expect(main.outerHTML).not.toMatch(/\bNaN\b|undefined|Infinity/);
  });

  test('Canonical zeigt auf die Hauptadresse, AdSense fehlt', () => {
    expect(seite.document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe(`${SITE}/${pfad}/`);
    expect(seite.html).not.toContain('googlesyndication.com/pagead/js');
  });

  test('fehlende Pflichtangabe wird gemeldet', async () => {
    const [erste, ...rest] = angaben.pflicht;
    const weg = [erste].flat();
    const uebrig = Object.fromEntries(Object.entries(angaben.beispiel).filter(([param]) => !weg.includes(param)));
    const andere = Object.keys(uebrig).length > 0 ? uebrig : { [weg[0]]: 'x' };
    const { document } = await rufe(`/${pfad}/?${beispielQuery({ beispiel: andere })}`);
    expect(rest).toBeDefined();
    expect(kasten(document)).toMatch(/^Kein Ergebnis/);
    expect(document.getElementById('link-werte')).toBeNull();
  });
});

describe('km-Kostenrechner', () => {
  test('rechnet nachvollziehbar: 6,5 l × 1,80 € + Vorgaben', async () => {
    const { document } = await rufe(`${KM}?${KM_WERTE}`);
    // Sprit 2.340 + Wartung 600 + Verschleiß 350 + fix 2.450 = 5.740 € auf 20.000 km
    expect(document.getElementById('costPerKm').textContent.replace(/\s/g, ' ')).toBe('0,287 €');
    expect(document.getElementById('annualTotal').textContent.replace(/\s/g, ' ')).toBe('5.740 €');
    expect(document.getElementById('annualKm').getAttribute('value')).toBe('20000');
    expect(kasten(document)).toContain('Wertverlust (€/Jahr): 1500');
  });

  test('0 ist ein gültiger Wert', async () => {
    const { document } = await rufe(`${KM}?${KM_WERTE}&maintenance=0&wear=0&depreciation=0&insurance=0&tax=0&other=0`);
    expect(document.getElementById('annualTotal').textContent.replace(/\s/g, ' ')).toBe('2.340 €');
  });

  test('ohne Schrägstrich am Ende geht es auch', async () => {
    expect((await rufe(`${KM.slice(0, -1)}?${KM_WERTE}`)).antwort.status).toBe(200);
  });

  test('HTML im Parameter kommt nicht in die Seite', async () => {
    const boese = encodeURIComponent('"><script>alert(1)</script>');
    const { html, document } = await rufe(`${KM}?${KM_WERTE}&tax=${boese}&${boese}=1`);
    expect(html).not.toContain('alert(1)');
    expect(kasten(document)).toContain('Kfz-Steuer (€/Jahr) (tax) ist keine Zahl.');
  });

  test('Antwort wird nirgends gespeichert', async () => {
    const { antwort } = await rufe(`${KM}?${KM_WERTE}`);
    expect(antwort.headers.get('cache-control')).toBe('no-store');
    expect(antwort.headers.get('referrer-policy')).toBe('same-origin');
  });
});

describe('Eine 0 wird gerechnet, nicht durch die Vorgabe ersetzt', () => {
  const text = (document, id) => document.getElementById(id).textContent.replace(/\s/g, ' ');

  test('Autofinanzierung mit 0 % Zins: 20.000 € auf 60 Monate', async () => {
    const { document } = await rufe('/geld/autofinanzierung-rechner/?autopreis=25000&eigenkapital=5000&laufzeit=60&zinssatz=0');
    expect(text(document, 'rate')).toBe('333,33 €');
  });

  test('Gehaltserhöhung um 0 € bringt 0 €', async () => {
    const { document } = await rufe('/geld/gehaltserhoehung-rechner/?brutto=3500&erhoehung=0&typ=euro&stklasse=I');
    expect(text(document, 'gewinn')).toBe('0,00 €');
  });

  test('Tilgungsplan mit 0 % Zins: 240.000 € bei 2 % Tilgung', async () => {
    const { document } = await rufe('/wohnen/tilgungsplan/?darlehen=240000&zins=0&tilgung=2');
    expect(text(document, 'rate')).toBe('400,00 €');
  });

  test('Kaufpreis 0 zeigt kein ∞', async () => {
    const { document } = await rufe('/wohnen/immobilienkauf-nebenkosten/?kaufpreis=0&bundesland=by');
    expect(document.querySelector('main').textContent).not.toContain('∞');
  });
});

describe('Weiche', () => {
  test.each(['', '?utm_source=x', '?gclid=1&fbclid=2', '?annual=5'])('lässt %s statisch', (query) => {
    expect(weiche(new Request(SITE + KM + query))).toBeUndefined();
  });

  test('Artikel und Übersichten bleiben unberührt', () => {
    expect(weiche(new Request(`${SITE}/auto/?annualKm=1`))).toBeUndefined();
    expect(weiche(new Request(`${SITE}/constructor/?annualKm=1`))).toBeUndefined();
  });

  test('utm neben Rechenwerten stört nicht', async () => {
    expect(kasten((await rufe(`${KM}?utm_source=x&${KM_WERTE}`)).document)).toContain('Ergebnis zu diesem Link');
  });

  test('Formulardaten (POST) bleiben unberührt', () => {
    expect(weiche(new Request(`${SITE}${KM}?${KM_WERTE}`, { method: 'POST' }))).toBeUndefined();
  });

  test('die Function kennt nur eigene Seiten', async () => {
    expect((await ergebnis(new Request(`${SITE}/ergebnis-intern/__proto__`))).status).toBe(404);
  });
});

describe('llms.txt', () => {
  const text = readFileSync(new URL('dist/llms.txt', WURZEL), 'utf8');
  const links = [...text.matchAll(/^- Beispiel: (\S+)$/gm)].map((m) => m[1]);

  test('nennt jeden Rechner mit genau einem Beispiel', () => {
    expect(links).toHaveLength(Object.keys(RECHNER_LINKS).length);
    expect(text).toContain(`> ${links.length} kostenlose Rechner`);
  });

  test('jeder Link darin liefert ein Ergebnis', async () => {
    const schlecht = [];
    for (const link of links) {
      const { document } = await rufe(link.slice(SITE.length));
      if (!kasten(document).startsWith('Ergebnis zu diesem Link')) schlecht.push(link);
    }
    expect(schlecht).toEqual([]);
  });

  test('Ergebnis-Links stehen nicht in der Sitemap', () => {
    expect(readFileSync(new URL('dist/sitemap-0.xml', WURZEL), 'utf8')).not.toMatch(/<loc>[^<]*\?/);
  });
});
