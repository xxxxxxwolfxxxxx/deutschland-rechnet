// Zahleneingaben lesen
//
// Das verbreitete Muster `parseFloat(wert) || vorgabe` ersetzt auch eine
// bewusst eingegebene 0 durch die Vorgabe: Wer beim Autokredit 0 € Eigenkapital
// eintrug, bekam bis zum 18.12.2026 still 5.000 € angerechnet.

/**
 * @param {string} text     Inhalt des Eingabefelds
 * @param {number} vorgabe  Wert für ein leeres oder unlesbares Feld
 * @returns {number}
 */
export function zahlOder(text, vorgabe) {
  const zahl = parseFloat(text);
  return Number.isFinite(zahl) ? zahl : vorgabe;
}
