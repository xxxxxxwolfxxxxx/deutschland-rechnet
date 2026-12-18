// Anleitung auf den Rechnerseiten und /llms.txt – beides aus demselben Katalog.
import { liesWert, paramName } from '../../public/scripts/link-werte.js';

/** Bereiche, in denen Eingaben persönlich sind (Gehalt, Gesundheit, Familie). */
const PERSOENLICH = ['geld', 'familie', 'gesundheit', 'versicherungen'];

const ZEICHEN = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (z) => ZEICHEN[z]);

export function beispielQuery(rechner) {
  return Object.entries(rechner.beispiel)
    .map(([param, wert]) => `${encodeURIComponent(param)}=${encodeURIComponent(wert).replace(/%2C/g, ',')}`)
    .join('&');
}

const feldVon = (rechner, param) => rechner.felder.find((f) => f.param === param);

/** Erlaubte Werte in Kurzform, z. B. „1 = I, 2 = II“ oder „500 bis 200000“. */
function erlaubt(feld) {
  if (feld.typ === 'checkbox') return 'ja, nein';
  if (feld.typ === 'date') return 'JJJJ-MM-TT';
  if (feld.optionen) {
    return feld.optionen
      .map(({ wert, text }) => (text === wert ? text : `${paramName(wert)} = ${text}`))
      .join(', ');
  }
  if (feld.max === undefined) return '';
  return `${feld.min ?? 0} bis ${feld.max}`.replaceAll('.', ',');
}

function gliedere(rechner) {
  const bedingt = Object.values(rechner.pflichtNach ?? {}).flatMap((je) => Object.values(je).flat());
  const noetig = new Set([...rechner.pflicht.flat(), ...bedingt, ...(rechner.pflichtWennSichtbar ?? [])]);
  return {
    noetig: rechner.felder.filter((f) => noetig.has(f.param)),
    moeglich: rechner.felder.filter((f) => !noetig.has(f.param)),
  };
}

/** Besonderheiten, die aus der Feldliste allein nicht hervorgehen. */
function hinweise(rechner) {
  const wahl = rechner.pflicht
    .filter(Array.isArray)
    .map((gruppe) => `Von ${gruppe.join(', ')} genügt eine Angabe.`);
  const bedingt = Object.entries(rechner.pflichtNach ?? {}).map(([param, je]) =>
    `Je nach ${param} nötig: ${Object.entries(je).map(([wert, felder]) => `${wert} → ${felder.join(', ')}`).join('; ')}.`);
  const sichtbar = rechner.pflichtWennSichtbar
    ? [`${rechner.pflichtWennSichtbar.join(', ')} nur, soweit der Rechner danach fragt.`]
    : [];
  return [...wahl, ...bedingt, ...sichtbar];
}

const feldHtml = (feld) => {
  const werte = erlaubt(feld);
  return `<code>${escapeHtml(feld.param)}</code> ${escapeHtml(feld.label)}${werte ? ` (${escapeHtml(werte)})` : ''}`;
};

/** Beispiel in Worten: „Bruttogehalt 3800, Steuerklasse I“. */
function beispielText(rechner) {
  return Object.entries(rechner.beispiel)
    .map(([param, wert]) => {
      const feld = feldVon(rechner, param);
      return `${feld.label.replace(/\s*\([^)]*\)/g, '')}: ${liesWert(wert, feld).anzeige}`;
    })
    .join(', ');
}

export function anleitungHtml(rechner) {
  const { noetig, moeglich } = gliedere(rechner);
  const persoenlich = PERSOENLICH.includes(rechner.pfad.split('/')[0]);
  return [
    '<details class="link-anleitung">',
    `<summary>${escapeHtml(rechner.titel)} per Link ausfüllen</summary>`,
    `<p>Beispiel: <a rel="nofollow" href="/${rechner.pfad}/?${escapeHtml(beispielQuery(rechner))}">${escapeHtml(beispielText(rechner))}</a></p>`,
    `<p><strong>Nötig:</strong> ${noetig.map(feldHtml).join('; ')}.</p>`,
    moeglich.length > 0 ? `<p><strong>Möglich:</strong> ${moeglich.map(feldHtml).join('; ')}.</p>` : '',
    ...hinweise(rechner).map((h) => `<p>${escapeHtml(h)}</p>`),
    persoenlich ? '<p>Ihre Werte stehen lesbar im Link. Jeder, der ihn bekommt, sieht sie.</p>' : '',
    '</details>',
  ].filter(Boolean).join('');
}

const feldZeile = (feld) => {
  const werte = erlaubt(feld);
  return `  - \`${feld.param}\`: ${feld.label}${werte ? ` [${werte}]` : ''}`;
};

function rechnerText(rechner, site) {
  const { noetig, moeglich } = gliedere(rechner);
  return [
    `### ${rechner.titel}`,
    `${rechner.beschreibung} Seite: ${site}/${rechner.pfad}/`,
    `- Beispiel: ${site}/${rechner.pfad}/?${beispielQuery(rechner)}`,
    '- Nötig:',
    ...noetig.map(feldZeile),
    ...(moeglich.length > 0 ? ['- Möglich:', ...moeglich.map(feldZeile)] : []),
    ...hinweise(rechner).map((h) => `- ${h}`),
  ].join('\n');
}

/**
 * @param {object[]} katalog
 * @param {{site: string, anzahl: number, bereiche: Record<string, string>}} rahmen
 */
export function llmsText(katalog, { site, anzahl, bereiche }) {
  const kopf = `# Deutschland rechnet

> ${anzahl} kostenlose Rechner für Deutschland: Geld, Wohnen, Energie, Auto, Familie, Gesundheit, Versicherungen und Boot.

## Rechner per Link bedienen

Hängen Sie die Werte als Parameter an die Adresse des Rechners. Die Antwort ist eine HTML-Seite, in der das Ergebnis schon steht; JavaScript ist nicht nötig.

- Der Kasten „Ergebnis zu diesem Link“ nennt die verwendeten Eingaben und alle Annahmen. Das Ergebnis folgt darunter im Rechner.
- Nicht genannte Felder behalten die Vorgabe des Rechners und stehen als Annahme im Kasten. Nennen Sie diese Annahmen bitte mit.
- Fehlt eine nötige Angabe oder ist ein Wert ungültig, steht dort „Kein Ergebnis“ mit dem Grund.
- Dezimalzahlen mit Komma oder Punkt, keine Tausendertrennzeichen: 3300 oder 6,5.
- Ja/Nein-Felder: ja oder nein. Datum: JJJJ-MM-TT.
- Werte in einem Link sind für jeden lesbar, der ihn bekommt. Keine Namen oder Kontonummern anhängen.

Die Ergebnisse sind Orientierungswerte und keine Steuer-, Rechts-, Anlage- oder medizinische Beratung.`;

  const teile = Object.entries(bereiche).map(([bereich, titel]) => {
    const rechner = katalog.filter((r) => r.pfad.startsWith(`${bereich}/`));
    return [`## ${titel}`, ...rechner.map((r) => rechnerText(r, site))].join('\n\n');
  });
  return `${[kopf, ...teile].join('\n\n')}\n`;
}
