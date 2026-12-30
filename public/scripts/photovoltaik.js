// Wirtschaftlichkeit einer Photovoltaik-Anlage auf dem Hausdach
//
// Rechtsstand: EEG 2027 – Gesetz für einen planbaren, kosteneffizienten,
// netzverträglichen und marktorientierten Ausbau der erneuerbaren Energien im
// Stromsektor vom 21.12.2026 (BGBl. 2026 I Nr. 426, verkündet am 23.12.2026,
// in Kraft am 01.01.2027), abgerufen am 29.12.2026 unter
// https://www.recht.bund.de/bgbl/1/2026/426/VO.html
//
// Für Inbetriebnahmen ab 1.1.2027 gilt:
//   - Einspeisevergütung gibt es nur noch für Anlagen mit WENIGER als 20 kW
//     (§ 21 Abs. 1 Satz 1 Nr. 1). Von 20 bis unter 50 kW wird der Strom in der
//     „Marktwertdurchleitung“ zum Jahresmarktwert (höchstens 10 ct) abzüglich
//     eines Abzugs vergütet (§ 21 Abs. 1 Satz 1 Nr. 3, § 23b, § 53 Abs. 3) –
//     kein fester Satz, deshalb rechnet dieses Modul nur unter 20 kWp.
//   - § 48 Abs. 2 Nr. 1: anzulegender Wert für Gebäudeanlagen unter 20 kW mit
//     Inbetriebnahme vor 2029 – 8 ct in den Zahlungsjahren 2027 und 2028,
//     7,5 ct 2029, danach 7,4 ct.
//   - § 53 Abs. 2: davon abzuziehen 1 ct (2027, 2028), 0,5 ct (2029), danach
//     0,4 ct. Die Einspeisevergütung beträgt damit in jedem Jahr 7,0 ct.
//   - § 49 Satz 1: Absenkung um 1 % je Halbjahr erst ab 1.8.2027.
//   - § 25 Abs. 1: Zahlung 20 Jahre lang, verlängert bis 31.12. des 20. Jahres.
//
// VORBEHALT § 104 EEG 2027: Die Zahlungsbestimmungen dürfen für Anlagen ab
// 2027 erst nach der beihilferechtlichen Genehmigung der EU-Kommission
// angewandt werden, die das BMWE im Bundesanzeiger bekannt macht. Am
// 29.12.2026 lag sie noch nicht vor, und die Bundesnetzagentur hatte noch
// keine Sätze für 2027 veröffentlicht. Die Sätze unten sind die gesetzlich
// festgelegten; ob sie ab Inbetriebnahme oder erst ab Genehmigung gezahlt
// werden, ist offen. Sobald die Genehmigung bekannt ist, hier nachziehen.
export const BEIHILFE_GENEHMIGUNG_LIEGT_VOR = false;

// Anzulegender Wert (§ 48 Abs. 2 Nr. 1) und Abzug (§ 53 Abs. 2) je
// Zahlungsjahr, Euro je kWh. Schlüssel ist das erste Jahr, ab dem der Wert gilt.
export const ANZULEGENDER_WERT = [
  { abJahr: 2027, euroProKwh: 0.08 },
  { abJahr: 2029, euroProKwh: 0.075 },
  { abJahr: 2030, euroProKwh: 0.074 },
];
export const ABZUG = [
  { abJahr: 2027, euroProKwh: 0.01 },
  { abJahr: 2029, euroProKwh: 0.005 },
  { abJahr: 2030, euroProKwh: 0.004 },
];

// Erstes Jahr des Inbetriebnahmezeitraums, für den dieses Modul rechnet.
export const INBETRIEBNAHME_JAHR = 2027;

// Ende des Inbetriebnahmezeitraums, für den die Sätze gelten: Ab 1.8.2027
// sinkt der anzulegende Wert für neue Anlagen nach § 49 EEG um 1 %.
export const VERGUETUNG_GUELTIG_BIS = '31. Juli 2027';

// Einspeisevergütung nur für Anlagen mit weniger als dieser Leistung.
export const LEISTUNGSGRENZE_KW = 20;

// § 25 Abs. 1 EEG: Vergütung für 20 Jahre zuzüglich des Inbetriebnahmejahres.
export const VERGUETUNGSDAUER_JAHRE = 20;

// Spezifischer Jahresertrag im deutschen Mittel über alle Ausrichtungen.
export const SPEZIFISCHER_ERTRAG = 950; // kWh je kWp und Jahr

// Alterung der Module, Herstellerangaben liegen typisch bei 0,4 bis 0,5 % p. a.
const DEGRADATION = 0.005;

// Versicherung, Wartung, Zählermiete und Rücklage für den Wechselrichter,
// üblicherweise mit rund 1 % der Investitionssumme pro Jahr angesetzt.
const BETRIEBSKOSTEN_ANTEIL = 0.01;

// Betrachtungszeitraum der Wirtschaftlichkeitsrechnung.
const BETRACHTUNG_JAHRE = 25;
const AMORTISATION_MAX_JAHRE = 30;

function rundeAufCent(betrag) {
  return Math.round(betrag * 100) / 100;
}

function wertImJahr(tabelle, jahr) {
  let wert = tabelle[0].euroProKwh;
  for (const zeile of tabelle) {
    if (jahr >= zeile.abJahr) wert = zeile.euroProKwh;
  }
  return wert;
}

/**
 * Einspeisevergütung einer Gebäudeanlage unter 20 kW mit Inbetriebnahme
 * 1.1. bis 31.7.2027 im angegebenen Zahlungsjahr: anzulegender Wert nach
 * § 48 Abs. 2 Nr. 1 minus Abzug nach § 53 Abs. 2 EEG 2027.
 *
 * @param {number} jahr Zahlungsjahr
 * @returns {number} Euro je kWh
 */
export function verguetungImZahlungsjahr(jahr) {
  return wertImJahr(ANZULEGENDER_WERT, jahr) - wertImJahr(ABZUG, jahr);
}

/**
 * Einspeisevergütung je kWh für eine Gebäudeanlage mit Inbetriebnahme 2027.
 *
 * Unter 20 kWp gilt ein Satz für die ganze Anlage; die frühere Mischung nach
 * Leistungsstufen (bis 10, 40, 100 kWp) gibt es für Neuanlagen nicht mehr.
 * Ab 20 kWp gibt es keine feste Einspeisevergütung, die Funktion liefert dann
 * `null`.
 *
 * @param {number} leistungKwp installierte Leistung in kWp
 * @returns {number|null} Euro pro kWh oder null ab 20 kWp
 */
export function verguetungProKwh(leistungKwp) {
  const leistung = Number(leistungKwp);
  if (Number.isFinite(leistung) && leistung >= LEISTUNGSGRENZE_KW) return null;
  return verguetungImZahlungsjahr(INBETRIEBNAHME_JAHR);
}

/**
 * Wirtschaftlichkeit einer PV-Anlage über 25 Jahre.
 *
 * Der Eigenverbrauch wird mit dem Strompreis bewertet (ersparter Zukauf), die
 * Einspeisung mit der Einspeisevergütung nach EEG 2027 – aber nur in den
 * ersten 20 Jahren. Danach bleibt allein die Stromkostenersparnis.
 *
 * Nicht abgebildet: Strompreissteigerung, Inflation und Zinsen auf das
 * eingesetzte Kapital. Alle Beträge sind daher nominal und in heutigen Preisen.
 *
 * @param {object} eingaben
 * @param {number} eingaben.leistungKwp installierte Leistung in kWp
 * @param {number} eingaben.investition Anschaffungskosten in Euro
 * @param {number} eingaben.strompreis Bezugspreis in Euro pro kWh
 * @param {number} [eingaben.eigenverbrauchAnteil] Anteil des selbst genutzten
 *   Stroms, 0 bis 1
 * @param {number} [eingaben.jahresertragFaktor] spezifischer Ertrag in
 *   kWh je kWp und Jahr
 * @param {number} [eingaben.betriebskostenAnteil] jährliche Betriebskosten als
 *   Anteil der Investition
 */
export function berechnePhotovoltaik({
  leistungKwp,
  investition,
  strompreis,
  eigenverbrauchAnteil = 0.3,
  jahresertragFaktor = SPEZIFISCHER_ERTRAG,
  betriebskostenAnteil = BETRIEBSKOSTEN_ANTEIL,
}) {
  const jahresertrag = leistungKwp * jahresertragFaktor;
  const eigenverbrauchKwh = jahresertrag * eigenverbrauchAnteil;
  const einspeisungKwh = jahresertrag * (1 - eigenverbrauchAnteil);

  const verguetung = verguetungProKwh(leistungKwp);
  if (verguetung === null) {
    throw new RangeError(
      `Für Anlagen ab ${LEISTUNGSGRENZE_KW} kWp gibt es seit 2027 keine feste Einspeisevergütung mehr; der Rechner gilt für Anlagen unter ${LEISTUNGSGRENZE_KW} kWp.`,
    );
  }
  const einsparungStrom = rundeAufCent(eigenverbrauchKwh * strompreis);
  const einspeiseerloese = rundeAufCent(einspeisungKwh * verguetung);
  const betriebskosten = rundeAufCent(investition * betriebskostenAnteil);

  // Überschuss eines Jahres. Die Degradation mindert Ersparnis und Erlöse,
  // die Betriebskosten laufen unverändert weiter.
  const ueberschussImJahr = (jahr) => {
    const faktor = Math.pow(1 - DEGRADATION, jahr - 1);
    const erloese = jahr <= VERGUETUNGSDAUER_JAHRE ? einspeiseerloese * faktor : 0;
    return einsparungStrom * faktor + erloese - betriebskosten;
  };

  let kumuliert = 0;
  let amortJahre = null;
  for (let jahr = 1; jahr <= AMORTISATION_MAX_JAHRE; jahr++) {
    kumuliert += ueberschussImJahr(jahr);
    if (kumuliert >= investition && amortJahre === null) amortJahre = jahr;
  }

  let ueberschuss25j = -investition;
  for (let jahr = 1; jahr <= BETRACHTUNG_JAHRE; jahr++) {
    ueberschuss25j += ueberschussImJahr(jahr);
  }

  return {
    jahresertragKwh: Math.round(jahresertrag),
    eigenverbrauchKwh: Math.round(eigenverbrauchKwh),
    einspeisungKwh: Math.round(einspeisungKwh),
    einsparungStrom,
    einspeiseerloese,
    betriebskosten,
    jahresueberschuss: rundeAufCent(einsparungStrom + einspeiseerloese - betriebskosten),
    verguetungCentProKwh: rundeAufCent(verguetung * 100),
    amortJahre,
    ueberschuss25j: rundeAufCent(ueberschuss25j),
  };
}
