"""Auswertung der ADAC-Gebrauchtwagenpreisliste für zwei Artikel.

Liefert die Konstanten in
  src/components/artikel/gebrauchtwagen-alter-kosten.astro
  src/components/artikel/elektroauto-gegen-verbrenner.astro (Restwert)

Aufruf (pdftotext aus poppler muss installiert sein):
  curl -o /tmp/gw.pdf https://assets.adac.de/Autodatenbank/Autokosten/gebrauchtwagenpreise.pdf
  python3 werkzeuge/adac-gebrauchtwagenpreise/auswerten.py /tmp/gw.pdf

Methode: Jede Tabellenzeile mit Neupreis wird mit ihren Baujahrsnotierungen
gelesen. Die Spalte einer Notierung ergibt sich aus der x-Position (rechte
Kante) im PDF, weil Zeilen mit Lücken in der Textfassung verrutschen.
Alter = Erhebungsjahr minus Baujahr. Je Altersstufe zählen die Zeilen, die
beide Baujahre notieren; Kennzahl ist jeweils der Median.
"""
import html
import re
import statistics as st
import subprocess
import sys

ERHEBUNGSJAHR = 2026          # Ausgabe Herbst/Winter 2026/27, Stand 10/2026
JAHRE = [2025, 2024, 2023, 2022, 2021, 2020, 2019]
SPALTEN_X = [374.5, 403.5, 433.0, 462.0, 491.5, 521.0, 550.5]  # rechte Kante
NEUPREIS_X = 344.5
JUNGWAGEN_ALTER = 2
PREISBAND = (25_000, 40_000)
PREISKLASSEN = [(0, 20_000), (20_000, 30_000), (30_000, 45_000), (45_000, 70_000), (70_000, 10**9)]
ANTRIEB_BAND = (30_000, 60_000)

PREIS = re.compile(r'^\d{1,3}(?:\.\d{3})*$')
WORT = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="[\d.]+">(.*?)</word>')

# Die Liste hat keine Kraftstoffspalte. Gezählt werden nur Zeilen, deren
# Bezeichnung den Antrieb eindeutig nennt; Hybride, Gas und Unklares fallen weg.
HYBRID = re.compile(r'hybrid|PHEV|MHEV|\beTSI\b|\beTFSI\b|Plug-in|48V|E-Tech(?! Electric)|\bTFSI e\b|\bTSI e\b|\bGTE\b|e-EAT|\b\d{3} ?e\b|Drive\d+e\b|e-POWER|e:HEV|\bHEV\b|Recharge|\bT[68]\b|mild|Eco-G|ECO-G|tribrid|Autogas|LPG|CNG|Erdgas|e-Boxer|E-FOUR|R-EV|4xe|i-MMD', re.I)
ELEKTRO = re.compile(r'kWh|\bElectric\b|Elettrica|e-tron|\bEV\d*\b|\bID\.|\bEQ[A-Z]\b|\biX\d?\b|\bi[4-7]\b|Mach-E|Taycan|Enyaq|Elroq|Model [3SXY]\b|IONIQ [56]|bZ4X|\bBorn\b|Tavascan|Standard-Range|Extended-Range|Long Range|Gen-E|\be:Ny1\b|Elektro|\be-(?:208|2008|308|3008|5008|C3|C4|C5|Berlingo|Rifter|Partner|Expert|Traveller|Jumpy|Spacetourer|Jumper|Boxer|Ducato|Scudo|Doblo|Combo|Vivaro|Movano|Zafira|Crafter|Transit|Up|Golf|NV200|Kastenwagen|Niro|Soul|Kona|Corsa|Mokka|Ypsilon)\b', re.I)
VERBRENNER = re.compile(r'\bTSI\b|\bTDI\b|\bTFSI\b|BlueHDi|PureTech|\bdCi\b|Multijet|\bCDI\b|EcoBoost|EcoBlue|T-GDI|\bCRDi\b|D-4D|\bGDI|\bTCe\b|\bSCe\b|Skyactiv-[GDX]|\bVTEC\b|\b\d{3}[di]\b|\b[sx]Drive\d{2}[di]\b|\bM\d{2}[di]\b|\b\d{3} ?d\b|\b\d\.\d\b|Diesel|Benzin|Turbo|\bJTDm?\b|\bTB\b|Boxer\b|\bTGDI\b|\bCDTI\b|VC-T|DIG-T|Dualjet|Boosterjet|\bHDi\b', re.I)


def antrieb(name):
    if HYBRID.search(name):
        return None
    e, v = bool(ELEKTRO.search(name)), bool(VERBRENNER.search(name))
    if e != v:
        return 'elektro' if e else 'verbrenner'
    return None


def zeilen(pdf):
    bbox = subprocess.run(['pdftotext', '-bbox', pdf, '-'], capture_output=True, text=True, check=True).stdout
    for seite in bbox.split('<page ')[1:]:
        reihen = {}
        for x0, y0, x1, t in WORT.findall(seite):
            y = next((k for k in reihen if abs(k - float(y0)) < 2.5), float(y0))
            reihen.setdefault(y, []).append((float(x0), float(x1), html.unescape(t)))
        for y in sorted(reihen):
            woerter = sorted(reihen[y])
            neu = [w for w in woerter if PREIS.match(w[2]) and w[0] > 300 and abs(w[1] - NEUPREIS_X) < 4]
            if not neu:
                continue
            preise = {}
            for x0, x1, t in woerter:
                if x0 <= 346 or not PREIS.match(t):
                    continue
                i = min(range(len(JAHRE)), key=lambda k: abs(SPALTEN_X[k] - x1))
                if abs(SPALTEN_X[i] - x1) > 8 or JAHRE[i] in preise:
                    raise SystemExit(f'Spalte nicht eindeutig: {t} bei x={x1}')
                preise[JAHRE[i]] = int(t.replace('.', ''))
            name = ' '.join(t for _, x1, t in woerter if x1 < 300)
            yield {'name': name, 'neupreis': int(neu[0][2].replace('.', '')), 'preise': preise}


def main(pdf):
    z = [r for r in zeilen(pdf) if r['preise']]
    print('Fahrzeugzeilen mit Neupreis und Notierung:', len(z))
    for r in z:  # Plausibilität: Ältere Baujahre dürfen nicht teurer notieren
        p = [r['preise'][j] for j in sorted(r['preise'], reverse=True)]
        assert all(a >= b for a, b in zip(p, p[1:])), r

    band = [r for r in z if PREISBAND[0] <= r['neupreis'] <= PREISBAND[1]]
    bj = ERHEBUNGSJAHR - JUNGWAGEN_ALTER
    neu = [r for r in band if bj in r['preise']]
    print(f'Neuwagen bis Baujahr {bj}: n={len(neu)}, Median Neupreis {st.median(r["neupreis"] for r in neu)}, '
          f'Restwert {st.median(r["preise"][bj] / r["neupreis"] for r in neu):.4f}')

    alle_quoten = []
    for alter in range(JUNGWAGEN_ALTER, ERHEBUNGSJAHR - JAHRE[-1]):
        a, b = ERHEBUNGSJAHR - alter, ERHEBUNGSJAHR - alter - 1
        rs = [r for r in band if a in r['preise'] and b in r['preise']]
        quoten = [(r['preise'][a] - r['preise'][b]) / r['preise'][a] for r in rs]
        alle_quoten += quoten
        print(f'Alter {alter}: wert {st.median(r["preise"][a] for r in rs)}, '
              f'verlust {st.median(r["preise"][a] - r["preise"][b] for r in rs)}, '
              f'quote {st.median(quoten):.4f}, n {len(rs)}')
    print(f'Jährliche Verlustquote über alle Altersstufen: {st.median(alle_quoten):.4f}')

    for lo, hi in PREISKLASSEN:
        rs = [r for r in z if lo <= r['neupreis'] < hi and bj in r['preise']]
        print(f'Preisklasse {lo}-{hi}: Restwert {st.median(r["preise"][bj] / r["neupreis"] for r in rs):.4f}, n {len(rs)}')

    for art in ('elektro', 'verbrenner'):
        rs = [r for r in z if ANTRIEB_BAND[0] <= r['neupreis'] <= ANTRIEB_BAND[1]
              and bj in r['preise'] and antrieb(r['name']) == art]
        print(f'{art} {ANTRIEB_BAND}: Restwert {st.median(r["preise"][bj] / r["neupreis"] for r in rs):.4f}, n {len(rs)}')


if __name__ == '__main__':
    main(sys.argv[1])
