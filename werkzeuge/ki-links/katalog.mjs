// Felder eines Rechners aus dem fertigen HTML lesen: Labels, Grenzen, Auswahl.
import { parseHTML } from 'linkedom';
import { normalisiere, paramName } from '../../public/scripts/link-werte.js';

const zahlOderNichts = (text) => (text === null || text === '' || Number.isNaN(Number(text)) ? undefined : Number(text));
const sauber = (text) => text.replace(/\s+/g, ' ').trim();

/** Labeltext ohne die Auswahltexte eines eingeschlossenen Feldes. */
function labelText(label) {
  const kopie = label.cloneNode(true);
  kopie.querySelectorAll('select, input, small').forEach((e) => e.remove());
  return sauber(kopie.textContent).replace(/:$/, '');
}

function labelVon(document, element) {
  const label = [...document.querySelectorAll('label')].find((l) => l.getAttribute('for') === element.id) ?? element.closest('label');
  return label ? labelText(label) : element.getAttribute('aria-label');
}

/** Liest die Seite das Feld mit parseInt, fielen Nachkommastellen sonst still weg. */
const istGanzzahl = (skript, id) => new RegExp(`parseInt\\(\\s*[^;\\n]{0,40}['"]${id}['"]\\)\\.value`).test(skript);

function liesFeld(document, element, skript, labels) {
  const typ = element.localName === 'select' ? 'select' : element.getAttribute('type');
  const param = paramName(element.id);
  const feld = { param, id: element.id, typ, label: labels[param] ?? labelVon(document, element) };
  if (typ === 'select') {
    feld.optionen = [...element.querySelectorAll('option')].map((o) => {
      const text = sauber(o.textContent);
      return { wert: o.getAttribute('value') ?? text, text };
    });
  }
  if (typ === 'number') {
    feld.min = zahlOderNichts(element.getAttribute('min'));
    feld.max = zahlOderNichts(element.getAttribute('max'));
    if (istGanzzahl(skript, element.id)) feld.ganz = true;
  }
  return feld;
}

function liesKnopf(document, knopf) {
  const knoepfe = [...document.querySelectorAll(knopf.auswahl)];
  if (knoepfe.length === 0) throw new Error(`Kein Knopf für ${knopf.param}: ${knopf.auswahl}`);
  if (knopf.typ === 'klicks') return { ...knopf, min: 0, ganz: true };
  return { ...knopf, optionen: knoepfe.map((k) => ({ wert: k.getAttribute(knopf.attribut), text: sauber(k.textContent) })) };
}

/** Prüft die von Hand gepflegten Angaben gegen die Seite; Tippfehler brechen den Build ab. */
function pruefeAngaben(pfad, felder, angaben) {
  const bekannt = new Set(felder.map((f) => f.param));
  const genannt = [
    ...angaben.pflicht.flat(),
    ...(angaben.pflichtWennSichtbar ?? []),
    ...Object.values(angaben.pflichtNach ?? {}).flatMap((je) => Object.values(je).flat()),
    ...Object.keys(angaben.beispiel),
    ...Object.keys(angaben.annahmen ?? {}),
    ...Object.keys(angaben.labels ?? {}),
  ];
  const fremd = genannt.filter((param) => !bekannt.has(param));
  if (fremd.length > 0) throw new Error(`${pfad}: unbekannte Felder in rechner-links.mjs: ${fremd.join(', ')}`);
  const ohneLabel = felder.filter((f) => !f.label);
  if (ohneLabel.length > 0) throw new Error(`${pfad}: Felder ohne Label: ${ohneLabel.map((f) => f.id).join(', ')}`);
  if (new Set(felder.map((f) => normalisiere(f.param))).size !== felder.length) throw new Error(`${pfad}: doppelte Parameter`);
}

/**
 * @param {string} pfad     z. B. 'auto/km-kostenrechner'
 * @param {string} html     fertige Seite
 * @param {string} skript   Rechenskript der Seite
 * @param {object} angaben  Eintrag aus rechner-links.mjs
 */
export function liesRechner(pfad, html, skript, angaben) {
  const { document } = parseHTML(html);
  const elemente = [...document.querySelectorAll('main input, main select')];
  if (elemente.some((e) => !e.id)) throw new Error(`${pfad}: Eingabefeld ohne id`);
  const felder = [
    ...(angaben.knoepfe ?? []).map((k) => liesKnopf(document, k)),
    ...elemente.map((e) => liesFeld(document, e, skript, angaben.labels ?? {})),
  ];
  pruefeAngaben(pfad, felder, angaben);
  const { pflicht, pflichtNach, pflichtWennSichtbar, annahmen } = angaben;
  return { pfad, felder, pflicht, pflichtNach, pflichtWennSichtbar, annahmen, beispiel: angaben.beispiel };
}
