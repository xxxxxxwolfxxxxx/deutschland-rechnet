// Eine Rechnerseite mit Werten aus dem Link berechnen und als HTML ausgeben.
import { pruefeLink, setzeWerte } from '../../public/scripts/link-werte.js';
import { parseHTML } from './dom.mjs';

const nichts = () => {};

/** Was die Seitenskripte außer dem Dokument erwarten. Zeitgeber laufen hier nicht. */
function umgebung(window) {
  return {
    document: window.document,
    window,
    Event: window.Event,
    navigator: {},
    localStorage: { getItem: () => null, setItem: nichts },
    setTimeout: () => 0,
    requestAnimationFrame: () => 0,
  };
}

function istSichtbar(element) {
  for (let e = element; e && e.localName !== 'main'; e = e.parentElement) {
    if (e.hasAttribute('hidden') || e.style?.display === 'none') return false;
    if (e.classList.contains('tab-panel') && !e.classList.contains('active')) return false;
  }
  return true;
}

function anzeige(document, feld) {
  const element = document.getElementById(feld.id);
  if (feld.typ === 'checkbox') return element.checked ? 'ja' : 'nein';
  if (feld.typ === 'select') return feld.optionen.find((o) => o.wert === element.value)?.text ?? element.value;
  if (feld.typ === 'date') return element.value.split('-').reverse().join('.');
  return String(element.value ?? '').replace('.', ',');
}

function baue(document, tag, text) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  return element;
}

function liste(document, titel, zeilen) {
  if (zeilen.length === 0) return [];
  const ul = baue(document, 'ul');
  ul.append(...zeilen.map((zeile) => baue(document, 'li', zeile)));
  return [baue(document, 'h3', titel), ul];
}

function setzeKasten(document, istFehler, inhalt) {
  const kasten = baue(document, 'section');
  kasten.id = 'link-ergebnis';
  kasten.className = istFehler ? 'link-ergebnis ist-fehler' : 'link-ergebnis';
  kasten.setAttribute('aria-labelledby', 'link-ergebnis-titel');
  const titel = baue(document, 'h2', istFehler ? 'Kein Ergebnis' : 'Ergebnis zu diesem Link');
  titel.id = 'link-ergebnis-titel';
  kasten.append(titel, ...inhalt);
  document.querySelector('main .calc-wrapper, main .calculator').prepend(kasten);
}

/** Die Adresse enthält persönliche Werte; Google soll sie nicht mitlesen. */
function entferneWerbung(document) {
  document.querySelectorAll('script[src*="googlesyndication.com"]').forEach((s) => s.remove());
}

/** Gibt dem Seitenskript die Werte mit, damit der Browser dasselbe rechnet. */
function gibBrowserMit(html, skript, schritte) {
  // „<“ als Escape, damit kein Wert das Skript-Element schließen kann.
  const json = JSON.stringify(schritte).replace(/</g, '\\u003c');
  const daten = `<script type="application/json" id="link-werte">${json}</script>`;
  const anhang = "\n;import('/scripts/link-werte.js').then((m) => m.uebernehmeAusSeite(document, Event));\n";
  const stelle = html.indexOf(skript);
  if (stelle < 0) throw new Error('Rechenskript im Ergebnis nicht wiedergefunden');
  const anfang = html.lastIndexOf('<script', stelle);
  return html.slice(0, anfang) + daten + html.slice(anfang, stelle) + skript + anhang + html.slice(stelle + skript.length);
}

function fehlerSeite(seite, fehler) {
  const window = parseHTML(seite.html);
  const { document } = window;
  entferneWerbung(document);
  setzeKasten(document, true, [
    baue(document, 'p', 'Mit den Angaben in diesem Link kann der Rechner nichts berechnen:'),
    ...liste(document, 'Bitte korrigieren', fehler),
    baue(document, 'p', 'Der Rechner darunter zeigt nur seine Vorgabewerte, kein Ergebnis zu diesem Link.'),
  ]);
  return { html: document.toString(), fehler };
}

/**
 * @param {{html: string, skript: string, rechner: object, starte: Function}} seite
 * @param {URLSearchParams} parameter
 * @returns {Promise<{html: string, fehler: string[]}>}
 */
export async function rendereErgebnis(seite, parameter) {
  const { rechner } = seite;
  const { fehler, eingaben } = pruefeLink(rechner, parameter);
  if (fehler.length > 0) return fehlerSeite(seite, fehler);

  const window = parseHTML(seite.html);
  const { document } = window;
  window.__base = '/';
  await seite.starte(umgebung(window));

  const feldZu = new Map(rechner.felder.map((f) => [f.param, f]));
  const genannt = new Map(eingaben.map((e) => [e.param, e]));
  const vorgaben = Object.entries(rechner.annahmen ?? {}).filter(([param]) => !genannt.has(param));
  const schritte = [...eingaben.map((e) => [e.param, e.wert]), ...vorgaben].map(([param, wert]) => {
    const { id, typ, auswahl, attribut } = feldZu.get(param);
    return { id, typ, auswahl, attribut, wert };
  });
  setzeWerte(document, schritte, window.Event);

  const sichtbar = (feld) => !feld.id || istSichtbar(document.getElementById(feld.id));
  const offen = (rechner.pflichtWennSichtbar ?? []).map((param) => feldZu.get(param)).filter((f) => !genannt.has(f.param) && sichtbar(f));
  if (offen.length > 0) return fehlerSeite(seite, offen.map((f) => `Es fehlt: ${f.label} (${f.param}).`));

  const zeile = (feld, wert) => `${feld.label}: ${wert}`;
  const wirksam = eingaben.filter((e) => sichtbar(feldZu.get(e.param)));
  const wirkungslos = eingaben.filter((e) => !sichtbar(feldZu.get(e.param)));
  const annahmen = rechner.felder
    .filter((f) => f.id && !genannt.has(f.param) && sichtbar(f))
    .map((f) => [f, anzeige(document, f)])
    .filter(([, wert]) => wert !== '');

  entferneWerbung(document);
  setzeKasten(document, false, [
    ...liste(document, 'Eingaben aus dem Link', wirksam.map((e) => zeile(e, e.anzeige))),
    ...liste(document, 'Annahmen, weil im Link nicht genannt', annahmen.map(([f, wert]) => zeile(f, wert))),
    ...liste(document, 'Hier ohne Einfluss', wirkungslos.map((e) => zeile(e, e.anzeige))),
    baue(document, 'p', 'Das Ergebnis steht im Rechner darunter. Die Werte sind für jeden lesbar, der diesen Link bekommt.'),
  ]);
  return { html: gibBrowserMit(document.toString(), seite.skript, schritte), fehler: [] };
}
