import { describe, test, expect } from 'vitest';
import { liesWert, normalisiere, paramName, pruefeLink } from '../../public/scripts/link-werte.js';

const zahl = { typ: 'number', min: 0, max: 100000 };
const klasse = { typ: 'select', optionen: [{ wert: '1', text: 'I' }, { wert: 'wände-extern', text: 'Fassade' }] };

describe('liesWert', () => {
  test.each([
    ['0', '0'], ['6,5', '6.5'], ['6.5', '6.5'], ['0,125', '0.125'], ['0.125', '0.125'],
    ['3300', '3300'], ['3.300,50', '3300.5'], [' 12 ', '12'], ['007', '7'],
  ])('liest %s als Zahl', (text, wert) => {
    expect(liesWert(text, zahl).wert).toBe(wert);
  });

  test.each(['3.300', '3,300', '12.300.000'])('lehnt mehrdeutiges %s ab statt zu raten', (text) => {
    expect(liesWert(text, zahl).fehler).toMatch(/mehrdeutig/);
  });

  test.each(['abc', '1e5', 'NaN', 'Infinity', '12 €', '0x10', '--1', '<b>1</b>', '3,300.50'])('lehnt %s ab', (text) => {
    expect(liesWert(text, zahl).fehler).toMatch(/keine Zahl/);
  });

  test('prüft Grenzen, auch ohne Angabe der Seite', () => {
    expect(liesWert('100001', zahl).fehler).toMatch(/zwischen 0 und 100000/);
    expect(liesWert('-1', { typ: 'number' }).fehler).toMatch(/zwischen/);
    expect(liesWert('99999999', { typ: 'number' }).fehler).toMatch(/zwischen/);
    expect(liesWert('-5', { typ: 'number', min: -10, max: 20 }).wert).toBe('-5');
  });

  test('verlangt ganze Zahlen, wo die Seite Nachkommastellen abschneidet', () => {
    expect(liesWert('2,5', { ...zahl, ganz: true }).fehler).toMatch(/ganze Zahl/);
  });

  test('liest Datum in beiden Schreibweisen und lehnt den 30. Februar ab', () => {
    expect(liesWert('2027-05-20', { typ: 'date' }).wert).toBe('2027-05-20');
    expect(liesWert('1.5.2027', { typ: 'date' }).wert).toBe('2027-05-01');
    expect(liesWert('2026-02-30', { typ: 'date' }).fehler).toMatch(/gültiges Datum/);
    expect(liesWert('0026-02-03', { typ: 'date' }).fehler).toMatch(/1900/);
  });

  test('Auswahl: nur bekannte Werte, Umlaute auch als ae/oe/ue', () => {
    expect(liesWert('waende-extern', klasse).wert).toBe('wände-extern');
    expect(liesWert('7', klasse).fehler).toBe('kennt nur: 1, waende-extern');
  });

  test('Haken: ja/nein und 1/0', () => {
    expect(liesWert('ja', { typ: 'checkbox' }).wert).toBe(true);
    expect(liesWert('0', { typ: 'checkbox' }).wert).toBe(false);
    expect(liesWert('vielleicht', { typ: 'checkbox' }).fehler).toBeTruthy();
  });

  test('begrenzt die Länge', () => {
    expect(liesWert('1'.repeat(41), zahl).fehler).toMatch(/zu lang/);
  });
});

describe('Namen', () => {
  test('Umlaute, auch als zerlegte Zeichen', () => {
    expect(paramName('förderung')).toBe('foerderung');
    expect(normalisiere('Fo\u0308rderung')).toBe('foerderung');
  });
});

describe('pruefeLink', () => {
  const rechner = {
    felder: [
      { param: 'art', label: 'Art', typ: 'select', optionen: [{ wert: 'a', text: 'A' }, { wert: 'b', text: 'B' }] },
      { param: 'betrag', label: 'Betrag', ...zahl },
      { param: 'zins', label: 'Zins', ...zahl },
      { param: 'rate', label: 'Rate', ...zahl },
    ],
    pflicht: ['art', ['zins', 'rate']],
    pflichtNach: { art: { a: ['betrag'] } },
  };
  const pruefe = (text) => pruefeLink(rechner, new URLSearchParams(text));

  test('nimmt vollständige Werte an, 0 eingeschlossen', () => {
    const { fehler, eingaben } = pruefe('betrag=0&art=a&zins=2,5');
    expect(fehler).toEqual([]);
    expect(eingaben.map((e) => [e.param, e.wert])).toEqual([['art', 'a'], ['betrag', '0'], ['zins', '2.5']]);
  });

  test('meldet fehlende Angaben, auch Alternativen und bedingte', () => {
    expect(pruefe('art=a').fehler).toEqual(['Es fehlt: Zins (zins) oder Rate (rate).', 'Es fehlt: Betrag (betrag).']);
    expect(pruefe('art=b&rate=5').fehler).toEqual([]);
  });

  test('ungültige Angabe gilt nicht zusätzlich als fehlend', () => {
    expect(pruefe('art=b&rate=x').fehler).toEqual(['Rate (rate) ist keine Zahl.']);
  });

  test('doppelte Angaben sind ein Fehler, fremde Parameter zählen nicht', () => {
    expect(pruefe('art=b&rate=1&rate=2').fehler).toEqual(['Rate (rate) ist mehrfach angegeben.']);
    expect(pruefe('art=b&rate=1&utm_source=x&<script>=1').fehler).toEqual([]);
  });

  test('Groß- und Kleinschreibung der Namen ist egal', () => {
    expect(pruefe('ART=b&Rate=1').fehler).toEqual([]);
  });
});
