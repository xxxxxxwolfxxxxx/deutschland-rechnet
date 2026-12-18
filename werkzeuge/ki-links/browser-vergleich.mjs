// Vergleicht jeden Rechner in echtem Chrome: Bedienung von Hand gegen Ergebnis-Link,
// einmal ohne JavaScript (so lesen es Assistenten) und einmal mit.
//
//   node werkzeuge/ki-links/browser-vergleich.mjs <Chrome-Pfad> [Basisadresse]
//
// Ohne Basisadresse läuft ein lokaler Server über dist/ und die Function; mit einer
// Deploy-Vorschau als Basisadresse wird Netlify selbst geprüft. Vorher bauen.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import weiche from '../../netlify/edge-functions/ergebnis-weiche.js';
import ergebnis from '../../netlify/functions/ergebnis.mjs';
import { SEITEN } from '../../netlify/generiert/seiten.mjs';
import { parseHTML } from '../../netlify/lib/dom.mjs';

const DIST = fileURLToPath(new URL('../../dist', import.meta.url));
const GLEICHZEITIG = 5;
const BREITEN = [320, 375];
// Ohne die echten Schriften wären gemessene Breiten wertlos; alles andere Fremde bleibt draußen.
const SCHRIFTEN = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };

async function starteServer() {
  const server = createServer(async (anfrage, antwort) => {
    const url = new URL(anfrage.url, `http://${anfrage.headers.host}`);
    const ziel = weiche(new Request(url));
    if (ziel) {
      const r = await ergebnis(new Request(ziel));
      antwort.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
      return;
    }
    const datei = path.join(DIST, url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname);
    const inhalt = datei.startsWith(DIST) ? await readFile(datei).catch(() => null) : null;
    antwort.writeHead(inhalt ? 200 : 404, { 'content-type': TYPEN[path.extname(datei)] ?? 'application/octet-stream' }).end(inhalt ?? '');
  });
  await new Promise((fertig) => { server.listen(0, '127.0.0.1', fertig); });
  return { basis: `http://127.0.0.1:${server.address().port}`, ende: () => server.close() };
}

/** Ein anderer gültiger Wert als die Vorgabe der Seite. */
function andererWert(document, feld) {
  if (feld.typ === 'klicks') return '2';
  if (feld.typ === 'checkbox') return document.getElementById(feld.id).checked ? 'nein' : 'ja';
  if (feld.typ === 'date') return '2025-09-17';
  if (feld.optionen) {
    const jetzt = feld.id ? document.getElementById(feld.id).value : feld.optionen[0].wert;
    const i = feld.optionen.findIndex((o) => o.wert === jetzt);
    return feld.optionen[(i + 1) % feld.optionen.length].wert;
  }
  const e = document.getElementById(feld.id);
  const schritt = Number(e.getAttribute('step')) || 1;
  const min = feld.min ?? 0;
  const start = Number(e.getAttribute('value') || min);
  const hoch = start + Math.max(schritt, Math.round((start * 0.1) / schritt) * schritt);
  const wert = hoch <= (feld.max ?? Infinity) ? hoch : Math.max(min, start - schritt);
  return String(Number(wert.toFixed(4)));
}

function faelle(html, rechner) {
  const { document } = parseHTML(html);
  const alle = Object.fromEntries(rechner.felder.map((f) => [f.param, andererWert(document, f)]));
  const reiter = rechner.felder.find((f) => f.typ === 'reiter');
  return [
    rechner.beispiel,
    ...(reiter ? reiter.optionen.map((o) => ({ ...alle, [reiter.param]: o.wert })) : [alle]),
  ];
}

// Läuft im Browser. Bewusst unabhängig von link-werte.js geschrieben, sonst prüfte
// sich das Modul selbst.
function bedieneVonHand(schritte) {
  const melde = (e) => ['input', 'change'].forEach((t) => e.dispatchEvent(new Event(t, { bubbles: true })));
  const setze = ({ id, typ, wert }) => {
    const e = document.getElementById(id);
    if (typ === 'checkbox') e.checked = wert === 'ja'; else e.value = wert;
    melde(e);
  };
  schritte.filter((s) => s.typ === 'reiter').forEach((s) => document.querySelector(`[data-tab="${s.wert}"]`).click());
  schritte.filter((s) => ['select', 'checkbox'].includes(s.typ)).forEach(setze);
  const zahlen = schritte.filter((s) => ['number', 'date'].includes(s.typ));
  zahlen.forEach(setze);
  zahlen.filter((s) => document.getElementById(s.id).value !== s.wert).forEach(setze);
  schritte.filter((s) => s.typ === 'klicks').forEach((s) => {
    for (let i = 0; i < Number(s.wert); i += 1) document.querySelector(s.auswahl).click();
  });
  document.querySelector('main form button[type="submit"]')?.click();
}

function liesSeite() {
  const main = document.querySelector('main').cloneNode(true);
  main.querySelectorAll('script, style, #link-ergebnis').forEach((e) => e.remove());
  main.normalize();
  const teile = [];
  const gehe = (n) => n.childNodes.forEach((k) => (k.nodeType === 3 ? teile.push(k.data) : gehe(k)));
  gehe(main);
  const felder = [...document.querySelectorAll('main input, main select')].map((e) => `${e.id}=${e.type === 'checkbox' ? e.checked : e.value}`);
  return { text: teile.join(' ').replace(/\s+/g, ' ').trim(), felder: felder.join('&') };
}

function unterschied(a, b) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return `„${a.slice(Math.max(0, i - 30), i + 40)}“ statt „${b.slice(Math.max(0, i - 30), i + 40)}“`;
}

async function oeffne(browser, basis, adresse, { js = true, fehler = [] } = {}) {
  const seite = await browser.newPage();
  await seite.setJavaScriptEnabled(js);
  await seite.setRequestInterception(true);
  seite.on('request', (r) => (r.url().startsWith(basis) || SCHRIFTEN.test(r.url()) ? r.continue() : r.abort()));
  seite.on('pageerror', (e) => fehler.push(String(e)));
  seite.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('ERR_FAILED')) fehler.push(m.text()); });
  await seite.goto(basis + adresse, { waitUntil: 'networkidle0' });
  return seite;
}

async function vergleiche(browser, basis, pfad, rechner, werte) {
  const maengel = [];
  const fehler = [];
  const feldZu = new Map(rechner.felder.map((f) => [f.param, f]));
  const schritte = Object.entries({ ...rechner.annahmen, ...werte }).map(([param, wert]) => {
    const { id, typ, auswahl } = feldZu.get(param);
    return { id, typ, auswahl, wert: typ === 'number' ? wert.replace(',', '.') : feldZu.get(param).optionen?.find((o) => o.wert === wert || pfadGleich(o.wert, wert))?.wert ?? wert };
  });
  const hand = await oeffne(browser, basis, pfad, { fehler });
  await hand.evaluate(bedieneVonHand, schritte);
  const soll = await hand.evaluate(liesSeite);
  await hand.close();

  const link = `${pfad}?${new URLSearchParams(werte)}`;
  for (const js of [false, true]) {
    const seite = await oeffne(browser, basis, link, { js, fehler });
    if (!(await seite.$('#link-ergebnis:not(.ist-fehler)'))) maengel.push(`JS ${js}: kein Ergebnis-Kasten`);
    const ist = await seite.evaluate(liesSeite);
    if (ist.text !== soll.text) maengel.push(`JS ${js}: Text ${unterschied(ist.text, soll.text)}`);
    if (ist.felder !== soll.felder) maengel.push(`JS ${js}: Felder ${unterschied(ist.felder, soll.felder)}`);
    if (js) maengel.push(...await pruefeBreiten(seite));
    await seite.close();
  }
  return [...maengel, ...fehler.map((f) => `Konsole: ${f}`)].map((m) => `${link}\n    ${m}`);
}

const pfadGleich = (a, b) => a.replace(/ä/g, 'ae').replace(/ß/g, 'ss') === b;

async function pruefeBreiten(seite) {
  const maengel = [];
  await seite.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  for (const width of BREITEN) {
    await seite.setViewport({ width, height: 800 });
    const [mit, ohne] = await seite.evaluate(() => {
      const breite = () => document.documentElement.scrollWidth;
      const neu = document.querySelectorAll('.link-ergebnis, .link-anleitung');
      const vorher = breite();
      neu.forEach((e) => { e.style.display = 'none'; });
      const nachher = breite();
      neu.forEach((e) => { e.style.display = ''; });
      return [vorher, nachher];
    });
    if (mit > width && mit > ohne) maengel.push(`Überlauf durch den Kasten oder die Anleitung bei ${width} px: ${mit} px`);
    else if (mit > width) ALTBESTAND.add(`${new URL(seite.url()).pathname} bei ${width} px: ${mit} px`);
  }
  return maengel;
}

/** Überlauf, den die Rechnerseite auch ohne die neuen Elemente hat. */
const ALTBESTAND = new Set();

const [chrome, fremdeBasis] = process.argv.slice(2);
if (!chrome) throw new Error('Aufruf: browser-vergleich.mjs <Chrome-Pfad> [Basisadresse]');
const { basis, ende } = fremdeBasis ? { basis: fremdeBasis.replace(/\/$/, ''), ende: () => {} } : await starteServer();
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'shell' });
const aufgaben = [];
for (const [pfad, lade] of Object.entries(SEITEN)) {
  const { html, rechner } = await lade();
  faelle(html, rechner).forEach((werte) => aufgaben.push([pfad, rechner, werte]));
}
const anzahl = aufgaben.length;
const maengel = [];
await Promise.all(Array.from({ length: GLEICHZEITIG }, async () => {
  for (let a = aufgaben.shift(); a; a = aufgaben.shift()) maengel.push(...await vergleiche(browser, basis, ...a));
}));
await browser.close();
ende();
maengel.forEach((m) => console.log(m));
if (ALTBESTAND.size > 0) console.log(`Überlauf der Seite selbst:\n  ${[...ALTBESTAND].sort().join('\n  ')}`);
console.log(`${Object.keys(SEITEN).length} Rechner, ${anzahl} Fälle, ${maengel.length} Abweichungen`);
process.exitCode = maengel.length > 0 ? 1 : 0;
