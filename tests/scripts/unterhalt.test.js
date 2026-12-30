import { describe, it, expect } from 'vitest';
import {
  berechneKindesunterhalt,
  DT_2027,
  MINDESTUNTERHALT,
  KINDERGELD,
  SELBSTBEHALT,
  BEDARF_EIGENER_HAUSSTAND,
} from '../../public/scripts/unterhalt.js';

describe('Düsseldorfer Tabelle 2027 – Tabellenwerk', () => {
  it('hat 15 Einkommensgruppen mit der obersten Grenze 11.200 €', () => {
    expect(DT_2027).toHaveLength(15);
    expect(DT_2027[0].bis).toBe(2100);
    expect(DT_2027[14].bis).toBe(11200);
  });

  it('Gruppe 1 entspricht dem Mindestunterhalt der Mindestunterhaltsverordnung', () => {
    expect(DT_2027[0].saetze).toEqual([497, 571, 669, 714]);
    expect(MINDESTUNTERHALT).toEqual([497, 571, 669]);
  });

  it('Gruppe 15 verdoppelt den Mindestunterhalt', () => {
    expect(DT_2027[14].saetze).toEqual([994, 1142, 1338, 1428]);
    // Gruppe 8 und 11 wie im PDF des OLG Düsseldorf, Stand 01.01.2027.
    expect(DT_2027[7].saetze).toEqual([716, 823, 964, 1029]);
    expect(DT_2027[10].saetze).toEqual([835, 960, 1124, 1200]);
    expect(DT_2027.map(g => g.bedarfskontrollbetrag)).toEqual(
      [null, 1800, 1900, 2000, 2100, 2200, 2300, 2400, 2500, 2600, 2900, 3300, 3800, 4400, 5100],
    );
  });

  it('leitet jeden Satz als aufgerundeten Prozentsatz des Mindestunterhalts ab', () => {
    // Gruppe 1-5: je +5 %, Gruppe 6-15: je +8 % des Mindestunterhalts.
    const prozent = [100, 105, 110, 115, 120, 128, 136, 144, 152, 160, 168, 176, 184, 192, 200];
    const basis = [...MINDESTUNTERHALT, 714];

    DT_2027.forEach((gruppe, i) => {
      gruppe.saetze.forEach((satz, stufe) => {
        expect(satz).toBe(Math.ceil((basis[stufe] * prozent[i]) / 100));
      });
    });
  });

  it('führt für jede Gruppe einen Bedarfskontrollbetrag', () => {
    expect(DT_2027[1].bedarfskontrollbetrag).toBe(1800);
    expect(DT_2027[14].bedarfskontrollbetrag).toBe(5100);
  });

  it('kennt die Selbstbehalte und das Kindergeld 2027', () => {
    expect(KINDERGELD).toBe(259);
    expect(SELBSTBEHALT.notwendigErwerbstaetig).toBe(1490);
    expect(SELBSTBEHALT.notwendigNichtErwerbstaetig).toBe(1240);
    expect(SELBSTBEHALT.angemessen).toBe(1800);
    expect(BEDARF_EIGENER_HAUSSTAND).toBe(1100);
  });
});

describe('berechneKindesunterhalt – Einstufung', () => {
  it('stuft bei nur einem Berechtigten eine Gruppe herauf', () => {
    // 3.000 € liegt in Gruppe 4 (2.901–3.300). Die Tabelle unterstellt zwei
    // Berechtigte, bei einem Berechtigten also Zuschlag durch Gruppe 5.
    const r = berechneKindesunterhalt({
      nettoEinkommen: 3000, alterKind: 8, anzahlBerechtigte: 1,
    });
    expect(r.einkommensgruppe).toBe(5);
    expect(r.bedarf).toBe(686);
    expect(r.zahlbetrag).toBe(556.5);
  });

  it('lässt zwei Berechtigte in der abgelesenen Gruppe', () => {
    const r = berechneKindesunterhalt({
      // 3.200 € liegt in Gruppe 4. Nach zwei Zahlbeträgen von je 527,50 €
      // bleiben 2.145 €, mehr als der Bedarfskontrollbetrag von 2.000 €.
      nettoEinkommen: 3200, alterKind: 8, anzahlBerechtigte: 2,
    });
    expect(r.einkommensgruppe).toBe(4);
    expect(r.bedarf).toBe(657);
  });

  it('ordnet die vier Altersstufen nach vollendetem Lebensjahr zu', () => {
    const stufen = [3, 8, 15, 19].map(
      alter => berechneKindesunterhalt({ nettoEinkommen: 2000, alterKind: alter, anzahlBerechtigte: 2 }).altersstufe,
    );
    expect(stufen).toEqual([1, 2, 3, 4]);
  });
});

describe('berechneKindesunterhalt – Bedarfskontrollbetrag', () => {
  it('stuft zurück, bis der Bedarfskontrollbetrag gewahrt ist', () => {
    // 3.000 € netto, drei Berechtigte: Ablesung Gruppe 4, wegen der dritten
    // Berechtigten Abschlag auf Gruppe 3. Dort verbleiben dem Pflichtigen nach
    // Abzug aller Zahlbeträge nur 1.501,50 € statt der geforderten 1.900 €.
    const r = berechneKindesunterhalt({
      nettoEinkommen: 3000, alterKind: 8, anzahlBerechtigte: 3,
    });
    expect(r.einkommensgruppeVorRueckstufung).toBe(3);
    expect(r.einkommensgruppe).toBe(1);
    expect(r.bedarf).toBe(571);
    expect(r.zahlbetrag).toBe(441.5);
    expect(r.rueckstufung).toBe(true);
  });

  it('stuft nie unter Gruppe 1 zurück', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 1600, alterKind: 8, anzahlBerechtigte: 2,
    });
    expect(r.einkommensgruppe).toBe(1);
    expect(r.bedarf).toBe(571);
  });

  it('lässt eine ausreichend gedeckte Gruppe unangetastet', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 3000, alterKind: 8, anzahlBerechtigte: 1,
    });
    expect(r.rueckstufung).toBe(false);
  });
});

describe('berechneKindesunterhalt – Kindergeldanrechnung § 1612b BGB', () => {
  it('rechnet bei minderjährigen Kindern das halbe Kindergeld an', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 3000, alterKind: 8, anzahlBerechtigte: 1,
    });
    expect(r.kindergeldAnrechnung).toBe(129.5);
    expect(r.zahlbetrag).toBe(r.bedarf - 129.5);
  });

  it('rechnet bei volljährigen Kindern das volle Kindergeld an', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 4000, alterKind: 20, anzahlBerechtigte: 2,
    });
    expect(r.kindergeldAnrechnung).toBe(259);
  });
});

describe('berechneKindesunterhalt – volljährige Kinder', () => {
  it('setzt für Studierende mit eigenem Hausstand den Festbedarf 1.100 € an', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 4000, alterKind: 21, anzahlBerechtigte: 1, eigenerHausstand: true,
    });
    expect(r.bedarf).toBe(1100);
    expect(r.zahlbetrag).toBe(841);
    expect(r.einkommensgruppe).toBeNull();
  });

  it('wendet gegenüber volljährigen Kindern den angemessenen Selbstbehalt an', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 2000, alterKind: 19, anzahlBerechtigte: 1,
    });
    expect(r.selbstbehalt).toBe(1800);
  });

  it('stellt privilegierte Volljährige minderjährigen Kindern gleich', () => {
    // § 1603 Abs. 2 Satz 2 BGB: unter 21, im Elternhaushalt, in allgemeiner
    // Schulausbildung – dann gilt der notwendige Selbstbehalt.
    const r = berechneKindesunterhalt({
      nettoEinkommen: 2000, alterKind: 19, anzahlBerechtigte: 1, schulausbildung: true,
    });
    expect(r.privilegiert).toBe(true);
    expect(r.selbstbehalt).toBe(1490);
  });

  it('privilegiert nicht mehr ab 21 Jahren', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 2000, alterKind: 21, anzahlBerechtigte: 1, schulausbildung: true,
    });
    expect(r.privilegiert).toBe(false);
    expect(r.selbstbehalt).toBe(1800);
  });
});

describe('berechneKindesunterhalt – Selbstbehalt und Mangelfall', () => {
  it('nutzt den niedrigeren Selbstbehalt für nicht Erwerbstätige', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 2000, alterKind: 8, anzahlBerechtigte: 1, erwerbstaetig: false,
    });
    expect(r.selbstbehalt).toBe(1240);
  });

  it('kürzt im Mangelfall auf das über dem Selbstbehalt liegende Einkommen', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 1700, alterKind: 15, anzahlBerechtigte: 1,
    });
    expect(r.mangelfall).toBe(true);
    expect(r.zahlbetrag).toBe(210); // 1.700 − 1.490
  });

  it('ergibt keinen Unterhalt unterhalb des Selbstbehalts', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 1300, alterKind: 8, anzahlBerechtigte: 1,
    });
    expect(r.zahlbetrag).toBe(0);
    expect(r.mangelfall).toBe(true);
  });

  it('verteilt die Last im Mangelfall auf alle Berechtigten', () => {
    // 1.900 € − 1.490 € Selbstbehalt = 410 € für zwei Berechtigte.
    const r = berechneKindesunterhalt({
      nettoEinkommen: 1900, alterKind: 15, anzahlBerechtigte: 2,
    });
    expect(r.mangelfall).toBe(true);
    expect(r.zahlbetrag).toBe(205);
  });
});

describe('berechneKindesunterhalt – Einkommen über der Tabelle', () => {
  it('kappt bei Gruppe 15 und weist darauf hin', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 15000, alterKind: 8, anzahlBerechtigte: 2,
    });
    expect(r.einkommensgruppe).toBe(15);
    expect(r.ueberTabelle).toBe(true);
  });

  it('bleibt innerhalb der Tabelle ohne Hinweis', () => {
    const r = berechneKindesunterhalt({
      nettoEinkommen: 5000, alterKind: 8, anzahlBerechtigte: 2,
    });
    expect(r.ueberTabelle).toBe(false);
  });
});
