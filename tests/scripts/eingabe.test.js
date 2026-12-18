import { describe, it, expect } from 'vitest';
import { zahlOder } from '../../public/scripts/eingabe.js';

describe('zahlOder', () => {
  it('eine eingegebene 0 bleibt 0 und wird nicht zum Vorgabewert', () => {
    expect(zahlOder('0', 5000)).toBe(0);
    expect(zahlOder('0.0', 2)).toBe(0);
  });

  it('übernimmt gewöhnliche und negative Zahlen', () => {
    expect(zahlOder('3.5', 2)).toBe(3.5);
    expect(zahlOder('-2', 2)).toBe(-2);
  });

  it('ein leeres oder unlesbares Feld liefert den Vorgabewert', () => {
    expect(zahlOder('', 30)).toBe(30);
    expect(zahlOder('abc', 30)).toBe(30);
  });
});
