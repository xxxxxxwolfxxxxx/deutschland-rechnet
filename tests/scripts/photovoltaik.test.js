import { describe, it, expect } from 'vitest';
import {
  berechnePhotovoltaik,
  verguetungProKwh,
  verguetungImZahlungsjahr,
  VERGUETUNGSDAUER_JAHRE,
  VERGUETUNG_GUELTIG_BIS,
  LEISTUNGSGRENZE_KW,
} from '../../public/scripts/photovoltaik.js';

// EEG 2027 (Gesetz vom 21.12.2026, BGBl. 2026 I Nr. 426, in Kraft seit
// 01.01.2027), Solaranlagen unter 20 kW ausschließlich an oder auf Gebäuden,
// Inbetriebnahme vom 1. Januar bis 31. Juli 2027:
//   § 48 Abs. 2 Nr. 1: anzulegender Wert 2027 und 2028 je 8 ct, 2029 7,5 ct,
//                      danach 7,4 ct je kWh
//   § 53 Abs. 2:       Abzug 2027 und 2028 je 1 ct, 2029 0,5 ct, danach 0,4 ct
//   Einspeisevergütung also in jedem Zahlungsjahr 7,0 ct je kWh.
//   § 21 Abs. 1 Nr. 1: Einspeisevergütung nur unter 20 kW.
//   § 49:              Absenkung um 1 % erst für Inbetriebnahmen ab 1.8.2027.
describe('verguetungImZahlungsjahr – § 48 Abs. 2 Nr. 1 und § 53 Abs. 2 EEG 2027', () => {
  it('ergibt 2027 und 2028 8 ct minus 1 ct = 7,0 ct', () => {
    expect(verguetungImZahlungsjahr(2027)).toBeCloseTo(0.08 - 0.01, 10);
    expect(verguetungImZahlungsjahr(2028)).toBeCloseTo(0.08 - 0.01, 10);
  });
  it('ergibt 2029 7,5 ct minus 0,5 ct = 7,0 ct', () => {
    expect(verguetungImZahlungsjahr(2029)).toBeCloseTo(0.075 - 0.005, 10);
  });
  it('ergibt ab 2030 7,4 ct minus 0,4 ct = 7,0 ct', () => {
    expect(verguetungImZahlungsjahr(2030)).toBeCloseTo(0.074 - 0.004, 10);
    expect(verguetungImZahlungsjahr(2046)).toBeCloseTo(0.07, 10);
  });
});

describe('verguetungProKwh – Einspeisevergütung nach EEG 2027', () => {
  it('vergütet Gebäudeanlagen unter 20 kWp mit 7,0 ct/kWh', () => {
    expect(verguetungProKwh(8)).toBeCloseTo(0.07, 10);
    expect(verguetungProKwh(15)).toBeCloseTo(0.07, 10);
    expect(verguetungProKwh(19.5)).toBeCloseTo(0.07, 10);
  });

  it('kennt ab 20 kWp keine feste Einspeisevergütung mehr (§ 21 Abs. 1 EEG 2027)', () => {
    expect(LEISTUNGSGRENZE_KW).toBe(20);
    expect(verguetungProKwh(20)).toBeNull();
    expect(verguetungProKwh(40)).toBeNull();
  });

  it('liefert für unbrauchbare Eingaben den Satz der kleinen Anlage', () => {
    expect(verguetungProKwh(0)).toBeCloseTo(0.07, 10);
    expect(verguetungProKwh(-5)).toBeCloseTo(0.07, 10);
    expect(verguetungProKwh(NaN)).toBeCloseTo(0.07, 10);
  });
});

describe('Geltungsdauer der Förderung', () => {
  it('vergütet 20 Jahre, nicht die gesamte Lebensdauer (§ 25 Abs. 1 EEG)', () => {
    expect(VERGUETUNGSDAUER_JAHRE).toBe(20);
  });

  it('nennt das Ende des Inbetriebnahmezeitraums der Sätze (§ 49 EEG 2027)', () => {
    expect(VERGUETUNG_GUELTIG_BIS).toBe('31. Juli 2027');
  });
});

describe('berechnePhotovoltaik – Ertrag und Erlöse', () => {
  const basis = {
    leistungKwp: 8,
    investition: 14000,
    strompreis: 0.31,
    eigenverbrauchAnteil: 0.3,
  };

  it('rechnet den Jahresertrag aus Leistung und spezifischem Ertrag', () => {
    const r = berechnePhotovoltaik(basis);
    expect(r.jahresertragKwh).toBe(7600); // 8 kWp × 950 kWh/kWp
    expect(r.eigenverbrauchKwh).toBe(2280);
    expect(r.einspeisungKwh).toBe(5320);
  });

  it('bewertet Eigenverbrauch mit dem Strompreis, Einspeisung mit dem EEG-Satz', () => {
    const r = berechnePhotovoltaik(basis);
    expect(r.einsparungStrom).toBe(706.8); // 2280 kWh × 0,31 €
    expect(r.einspeiseerloese).toBe(372.4); // 5320 kWh × 0,070 €
  });

  it('zieht Betriebskosten ab – Versicherung, Wartung, Zählermiete, Rücklage', () => {
    const r = berechnePhotovoltaik(basis);
    expect(r.betriebskosten).toBe(140); // 1,0 % von 14.000 €
    expect(r.jahresueberschuss).toBe(939.2); // 706,80 + 372,40 − 140
  });

  it('lässt die Betriebskostenquote überschreiben', () => {
    const r = berechnePhotovoltaik({ ...basis, betriebskostenAnteil: 0 });
    expect(r.betriebskosten).toBe(0);
    expect(r.jahresueberschuss).toBe(1079.2);
  });

  it('weist den angewandten Vergütungssatz aus', () => {
    expect(berechnePhotovoltaik(basis).verguetungCentProKwh).toBe(7);
    expect(berechnePhotovoltaik({ ...basis, leistungKwp: 15 })).toHaveProperty(
      'verguetungCentProKwh',
      7,
    );
  });

  it('lehnt Anlagen ab 20 kWp ab, statt eine Vergütung zu erfinden', () => {
    expect(() => berechnePhotovoltaik({ ...basis, leistungKwp: 20 })).toThrow(/20 kWp/);
  });
});

describe('berechnePhotovoltaik – Amortisation', () => {
  const basis = {
    leistungKwp: 8,
    investition: 14000,
    strompreis: 0.31,
    eigenverbrauchAnteil: 0.3,
  };

  it('amortisiert die Beispielanlage nach 16 Jahren', () => {
    // Kumulierter Überschuss mit 0,5 % Degradation pro Jahr:
    // nach 15 Jahren 13.533,51 €, nach 16 Jahren 14.394,55 € > 14.000 €
    expect(berechnePhotovoltaik(basis).amortJahre).toBe(16);
  });

  it('meldet keine Amortisation, wenn sie in 30 Jahren nicht eintritt', () => {
    const r = berechnePhotovoltaik({ ...basis, investition: 90000 });
    expect(r.amortJahre).toBeNull();
  });

  it('amortisiert schneller, je höher der Eigenverbrauch ist', () => {
    const wenig = berechnePhotovoltaik({ ...basis, eigenverbrauchAnteil: 0.2 });
    const viel = berechnePhotovoltaik({ ...basis, eigenverbrauchAnteil: 0.7 });
    expect(viel.amortJahre).toBeLessThan(wenig.amortJahre);
  });
});

describe('berechnePhotovoltaik – Überschuss über 25 Jahre', () => {
  const basis = {
    leistungKwp: 8,
    investition: 14000,
    strompreis: 0.31,
    eigenverbrauchAnteil: 0.3,
  };

  it('rechnet die Einspeisevergütung nur für 20 Jahre', () => {
    // Einsparung 25 Jahre: 706,80 € × 23,5558 (Degressionssumme) = 16.649 €
    // Einspeisung 20 Jahre: 372,40 € × 19,0779 = 7.105 €
    // abzüglich 25 × 140 € Betriebskosten und 14.000 € Investition
    expect(berechnePhotovoltaik(basis).ueberschuss25j).toBeCloseTo(6253.96, 1);
  });

  it('bleibt unter dem Wert, den 25 Jahre Vergütung ergäben', () => {
    const r = berechnePhotovoltaik(basis);
    const mit25JahrenVerguetung =
      r.ueberschuss25j + r.einspeiseerloese * 5 * 0.9;
    expect(r.ueberschuss25j).toBeLessThan(mit25JahrenVerguetung);
  });

  it('weist den Ertrag nach dem Ende der Förderung weiterhin aus', () => {
    // Ab Jahr 21 bleibt die Stromkostenersparnis, die Vergütung entfällt.
    const r = berechnePhotovoltaik(basis);
    expect(r.ueberschuss25j).toBeGreaterThan(0);
  });
});
