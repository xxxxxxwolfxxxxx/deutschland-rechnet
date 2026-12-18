// Rechenwerte aus einem Link prüfen und in die Felder eines Rechners setzen.
//
// Läuft an zwei Stellen: in der Netlify Function (DOM-Emulator) und im Browser,
// wenn ein Ergebnis-Link geöffnet wird. Gerechnet wird hier nichts – das macht
// allein das Skript der jeweiligen Rechnerseite.

const MAX_LAENGE = 40;
/** Obergrenze für Felder, deren Seite selbst kein `max` nennt. */
const MAX_OHNE_ANGABE = 10_000_000;

const JA = ['1', 'ja', 'true', 'an', 'on', 'x'];
const NEIN = ['0', 'nein', 'false', 'aus', 'off', ''];
const UMLAUTE = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

const ZAHL = /^[+-]?\d+(?:[.,]\d+)?$/;
const TAUSENDER_MIT_KOMMA = /^[+-]?[1-9]\d{0,2}(?:\.\d{3})+,\d+$/;
const MEHRDEUTIG = /^[+-]?[1-9]\d{0,2}(?:[.,]\d{3})+$/;
const DATUM_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATUM_DE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;

/** Vergleichsform für Namen und Auswahlwerte: klein, ohne Umlaute. */
export function normalisiere(text) {
  return String(text).normalize('NFC').toLowerCase().replace(/[äöüß]/g, (z) => UMLAUTE[z]);
}

/** Adressname eines Feldes: wie die ID, nur ohne Umlaute. */
export function paramName(id) {
  return id.normalize('NFC').replace(/[äöüß]/g, (z) => UMLAUTE[z]);
}

const deutsch = (zahl) => String(zahl).replace('.', ',');

function liesZahl(text, feld) {
  if (MEHRDEUTIG.test(text)) return { fehler: 'ist mehrdeutig. Bitte ohne Tausendertrennzeichen schreiben' };
  const roh = TAUSENDER_MIT_KOMMA.test(text) ? text.replace(/\./g, '') : text;
  if (!ZAHL.test(roh)) return { fehler: 'ist keine Zahl' };
  const zahl = Number(roh.replace(',', '.'));
  const min = feld.min ?? 0;
  const max = feld.max ?? MAX_OHNE_ANGABE;
  if (zahl < min || zahl > max) return { fehler: `muss zwischen ${deutsch(min)} und ${deutsch(max)} liegen` };
  if (feld.ganz && !Number.isInteger(zahl)) return { fehler: 'muss eine ganze Zahl sein' };
  return { wert: String(zahl), anzeige: deutsch(zahl) };
}

function liesDatum(text) {
  const iso = DATUM_ISO.exec(text);
  const de = DATUM_DE.exec(text);
  const teile = iso ? [iso[1], iso[2], iso[3]] : de ? [de[3], de[2].padStart(2, '0'), de[1].padStart(2, '0')] : null;
  const wert = teile?.join('-');
  const zeit = wert ? new Date(`${wert}T00:00:00Z`) : null;
  // 2026-02-30 ergäbe sonst still den 2. März.
  if (!zeit || Number.isNaN(zeit.getTime()) || zeit.toISOString().slice(0, 10) !== wert) {
    return { fehler: 'ist kein gültiges Datum (JJJJ-MM-TT)' };
  }
  if (teile[0] < '1900' || teile[0] > '2100') return { fehler: 'muss zwischen 1900 und 2100 liegen' };
  return { wert, anzeige: `${teile[2]}.${teile[1]}.${teile[0]}` };
}

function liesAuswahl(text, feld) {
  const gesucht = normalisiere(text).replace(',', '.');
  const option = feld.optionen.find((o) => normalisiere(o.wert) === gesucht);
  if (!option) return { fehler: `kennt nur: ${feld.optionen.map((o) => paramName(o.wert)).join(', ')}` };
  return { wert: option.wert, anzeige: option.text };
}

function liesHaken(text) {
  const gesucht = normalisiere(text);
  if (JA.includes(gesucht)) return { wert: true, anzeige: 'ja' };
  if (NEIN.includes(gesucht)) return { wert: false, anzeige: 'nein' };
  return { fehler: 'kennt nur: ja, nein' };
}

/** Einen Textwert für ein Feld prüfen. Ergebnis: {wert, anzeige} oder {fehler}. */
export function liesWert(text, feld) {
  const sauber = String(text).trim();
  if (sauber.length > MAX_LAENGE) return { fehler: 'ist zu lang' };
  if (feld.typ === 'checkbox') return liesHaken(sauber);
  if (sauber === '') return { fehler: 'ist leer' };
  if (feld.typ === 'select' || feld.typ === 'reiter') return liesAuswahl(sauber, feld);
  if (feld.typ === 'date') return liesDatum(sauber);
  return liesZahl(sauber, feld);
}

/** Alle Pflichtangaben für die gegebenen Werte; `pflichtNach` hängt an einem Parameter. */
function pflichtangaben(rechner, werte) {
  const bedingt = Object.entries(rechner.pflichtNach ?? {}).flatMap(([param, je]) => je[werte.get(param)?.wert] ?? []);
  return [...rechner.pflicht, ...bedingt];
}

/**
 * Adresswerte gegen die Felder eines Rechners prüfen.
 *
 * @param {{felder: object[], pflicht: Array<string|string[]>, pflichtNach?: object}} rechner
 * @param {URLSearchParams} parameter
 * @returns {{fehler: string[], eingaben: object[]}}
 */
export function pruefeLink(rechner, parameter) {
  const feldZu = new Map(rechner.felder.map((f) => [normalisiere(f.param), f]));
  const werte = new Map();
  const genannt = new Set();
  const fehler = [];

  for (const [name, text] of parameter) {
    const feld = feldZu.get(normalisiere(name));
    if (!feld) continue;
    if (genannt.has(feld.param)) {
      fehler.push(`${feld.label} (${feld.param}) ist mehrfach angegeben.`);
      continue;
    }
    genannt.add(feld.param);
    const gelesen = liesWert(text, feld);
    if (gelesen.fehler) fehler.push(`${feld.label} (${feld.param}) ${gelesen.fehler}.`);
    else werte.set(feld.param, gelesen);
  }

  const name = (param) => `${feldZu.get(normalisiere(param)).label} (${param})`;
  for (const angabe of pflichtangaben(rechner, werte)) {
    const moeglich = [angabe].flat();
    if (moeglich.some((param) => genannt.has(param))) continue;
    fehler.push(`Es fehlt: ${moeglich.map(name).join(' oder ')}.`);
  }

  const eingaben = rechner.felder
    .filter((f) => werte.has(f.param))
    .map((f) => ({ param: f.param, label: f.label, ...werte.get(f.param) }));
  return { fehler, eingaben };
}

/** Reihenfolge beim Setzen: Eine Auswahl kann andere Felder der Seite überschreiben. */
const RANG = { reiter: 0, select: 1, checkbox: 1, klicks: 3 };
const rang = (schritt) => RANG[schritt.typ] ?? 2;

const feldWert = (element, typ) => (typ === 'checkbox' ? element.checked : element.value);

function setzeFeld(document, schritt, Event) {
  if (schritt.typ === 'reiter') {
    const knopf = [...document.querySelectorAll(schritt.auswahl)].find((k) => k.getAttribute(schritt.attribut) === schritt.wert);
    knopf.dispatchEvent(new Event('click', { bubbles: true }));
    return;
  }
  if (schritt.typ === 'klicks') {
    const knopf = document.querySelector(schritt.auswahl);
    for (let i = 0; i < Number(schritt.wert); i += 1) knopf.dispatchEvent(new Event('click', { bubbles: true }));
    return;
  }
  const element = document.getElementById(schritt.id);
  if (schritt.typ === 'checkbox') element.checked = schritt.wert;
  else element.value = schritt.wert;
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Geprüfte Werte in die Seite setzen und ihren Rechner auslösen.
 *
 * @param {Document} document
 * @param {object[]} schritte  Felder mit `wert`
 * @param {typeof Event} Event
 */
export function setzeWerte(document, schritte, Event) {
  [...schritte].sort((a, b) => rang(a) - rang(b)).forEach((schritt) => setzeFeld(document, schritt, Event));
  // Ein Feld kann ein anderes nachträglich überschrieben haben (PS → Verbrauch).
  // Was ausdrücklich im Link steht, gilt.
  schritte
    .filter((s) => s.id && feldWert(document.getElementById(s.id), s.typ) !== s.wert)
    .forEach((schritt) => setzeFeld(document, schritt, Event));

  // Seiten mit „Berechnen“-Knopf rechnen erst beim Absenden.
  const formular = document.querySelector('main form button[type="submit"]')?.closest('form');
  formular?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

/** Im Browser: die Werte setzen, die die Function der Seite mitgegeben hat. */
export function uebernehmeAusSeite(document, Event) {
  const daten = document.getElementById('link-werte');
  if (!daten) return;
  setzeWerte(document, JSON.parse(daten.textContent), Event);

  // Nach der ersten eigenen Änderung beschreibt der Kasten das Ergebnis nicht mehr.
  const kasten = document.getElementById('link-ergebnis');
  const verwerfen = (ereignis) => {
    if (!ereignis.isTrusted || kasten.contains(ereignis.target)) return;
    if (ereignis.type === 'click' && !ereignis.target.closest('main button')) return;
    kasten.remove();
    ['input', 'click'].forEach((typ) => document.removeEventListener(typ, verwerfen, true));
  };
  ['input', 'click'].forEach((typ) => document.addEventListener(typ, verwerfen, true));
}
