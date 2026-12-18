// Pflichtangaben und Beispiel je Rechner – gemeinsame Grundlage für die
// Anleitung auf den Seiten, /llms.txt und die Prüfung der Ergebnis-Links.
//
// Labels, Grenzen und Auswahlwerte stehen bewusst nicht hier: Der Build liest
// sie aus dem HTML der Seite (werkzeuge/ki-links/katalog.mjs).
//
// pflicht       Parameter, ohne die es kein Ergebnis gibt. Eine Liste in der
//               Liste bedeutet: eine dieser Angaben genügt.
// pflichtNach   zusätzliche Pflichtangaben je nach Wert eines Parameters
// pflichtWennSichtbar  Pflicht nur, solange die Seite das Feld anzeigt
// beispiel      Werte des Beispiel-Links, absichtlich anders als die Vorgaben
// annahmen      Wert für ein nicht genanntes Feld, wenn die Vorgabe der Seite
//               als Annahme falsch wäre (z. B. eine zweite Schuld)
// labels        wo das Label der Seite allein nicht eindeutig ist
// knoepfe       Angaben, für die es auf der Seite nur Knöpfe gibt

const verbrenner = (text) => `Verbrenner: ${text}`;
const eAuto = (text) => `E-Auto: ${text}`;

export const RECHNER_LINKS = {
  // GELD
  'geld/brutto-netto-rechner': { pflicht: ['brutto', 'steuerklasse'], beispiel: { brutto: '3800', steuerklasse: '1', bundesland: 'BY', kinder: '0' } },
  'geld/kurzarbeitergeld-rechner': { pflicht: ['brutto', 'ausfall', 'stklasse'], beispiel: { brutto: '3200', ausfall: '50', stklasse: '3', kind: 'ja' } },
  'geld/abfindungsrechner': { pflicht: ['gehalt', 'jahre', 'zve'], beispiel: { gehalt: '4200', jahre: '12', monate: '0', zve: '48000' } },
  'geld/kuendigungsfrist-rechner': { pflicht: ['seite', 'eintrittsdatum', 'kuendigungsdatum'], beispiel: { seite: 'arbeitgeber', eintrittsdatum: '2015-04-01', kuendigungsdatum: '2027-02-10' }, labels: { probezeitMonate: 'Dauer der Probezeit (Monate)' } },
  'geld/arbeitslosengeld-rechner': { pflicht: ['brutto', 'stklasse', 'versicherungsmonate', 'alter'], beispiel: { brutto: '4000', stklasse: '3', versicherungsmonate: '48', alter: '59', kind: 'ja' } },
  'geld/einkommensteuer-rechner': { pflicht: ['einkommen', 'tarif'], beispiel: { einkommen: '62000', tarif: 'zusammen', kinder: '2' } },
  'geld/steuernachzahlung-rechner': { pflicht: ['brutto', 'stklasse'], beispiel: { brutto: '52000', stklasse: '3', partnerBrutto: '28000', partnerKlasse: '5', werbung: '2400' } },
  'geld/gehaltserhoehung-rechner': { pflicht: ['brutto', 'erhoehung', 'typ', 'stklasse'], beispiel: { brutto: '3600', erhoehung: '5', typ: 'prozent', stklasse: 'I' }, labels: { typ: 'Einheit der Erhöhung' } },
  'geld/kreditvergleich': { pflicht: ['kreditbetrag', 'laufzeit', ['zins1', 'rate1'], ['zins2', 'rate2']], beispiel: { kreditbetrag: '15000', laufzeit: '48', zins1: '6,5', zins2: '5,2' }, labels: { zins1: 'Angebot 1: Sollzins (% p. a.)', rate1: 'Angebot 1: Rate (€), ersetzt den Zins', zins2: 'Angebot 2: Sollzins (% p. a.)', rate2: 'Angebot 2: Rate (€), ersetzt den Zins' } },
  'geld/sparen-rechner': { pflicht: ['start', 'sparplan', 'zins', 'jahre'], beispiel: { start: '5000', sparplan: '150', zins: '3', jahre: '15' } },
  'geld/steuerklasse-optimieren': { pflicht: ['einkommen1', 'einkommen2'], beispiel: { einkommen1: '58000', einkommen2: '24000', kinder: '2' } },
  'geld/abgeltungsteuer-rechner': { pflicht: ['kapital'], beispiel: { kapital: '3500', freibetrag: '1000', bundesland: 'BY', kirchensteuer: 'ja' } },
  'geld/etf-sparplan-rechner': { pflicht: ['sparrate', 'rendite', 'laufzeit'], beispiel: { sparrate: '250', rendite: '6', laufzeit: '25' } },
  'geld/fire-rechner': { pflicht: ['einkommen', 'ausgaben', 'vermoegen'], beispiel: { einkommen: '60000', ausgaben: '32000', vermoegen: '45000', rendite: '5' } },
  'geld/gewerbesteuer-rechner': { pflicht: ['gewerbeertrag', 'hebesatz', 'rechtsform'], beispiel: { gewerbeertrag: '85000', hebesatz: '450', rechtsform: 'einzel' } },
  'geld/gmbh-vs-einzelunternehmen': { pflicht: ['gewinn', 'ausschuettung'], beispiel: { gewinn: '200000', ausschuettung: '60000', hebesatz: '450' } },
  'geld/schuldentilgungs-rechner': { pflicht: ['schuld1', 'zins1', 'rate'], beispiel: { schuld1: '4000', zins1: '11', schuld2: '9000', zins2: '6', rate: '400' }, annahmen: { schuld2: '0', schuld3: '0' } },
  'geld/notgroschen-rechner': { pflicht: ['ausgaben', 'status'], beispiel: { ausgaben: '2400', status: 'selbst', kinder: '1' } },
  'geld/krypto-steuern-rechner': { pflicht: ['gewinn', 'zve'], beispiel: { gewinn: '4200', zve: '45000' } },
  'geld/homeoffice-pauschale': { pflicht: ['tage', 'einkommen'], beispiel: { tage: '180', einkommen: '55000', sonstige: '1500' } },
  'geld/autofinanzierung-rechner': { pflicht: ['autopreis', 'eigenkapital', 'laufzeit', 'zinssatz'], beispiel: { autopreis: '22000', eigenkapital: '4000', laufzeit: '48', zinssatz: '4,9' } },
  'geld/rentenlucken-rechner': { pflicht: ['brutto', 'beginn', 'wunsch', 'bis'], beispiel: { brutto: '1650', beginn: '2050', wunsch: '2300', bis: '24' } },
  'geld/etf-renditerechner': { pflicht: ['anfangsinvest', 'sparrate', 'rendite', 'jahre'], beispiel: { anfangsinvest: '10000', sparrate: '300', rendite: '6', jahre: '18' } },

  // WOHNEN
  'wohnen/tilgungs-kreditrechner': { pflicht: ['betrag', 'zins', 'laufzeit'], beispiel: { betrag: '250000', zins: '3,8', laufzeit: '25' } },
  'wohnen/grunderwerbsteuer-rechner': { pflicht: ['kaufpreis', 'bundesland'], beispiel: { kaufpreis: '420000', bundesland: 'by' } },
  'wohnen/mietpreisbremse-rechner': { pflicht: ['vergleich', 'aktmiete', 'flaeche'], beispiel: { vergleich: '11', aktmiete: '13,5', flaeche: '62' } },
  'wohnen/immobilienkauf-nebenkosten': { pflicht: ['kaufpreis', 'bundesland'], beispiel: { kaufpreis: '365000', bundesland: 'he', makler: '0' } },
  'wohnen/mietrechner': { pflicht: ['kaltmiete', 'flaeche', 'betriebskosten', 'heizkosten'], beispiel: { kaltmiete: '720', flaeche: '64', betriebskosten: '140', heizkosten: '95', aufzug: 'ja' } },
  'wohnen/kaufen-vs-mieten': { pflicht: ['kaufpreis', 'miete', 'eigenkapital', 'zins', 'laufzeit', 'bundesland'], beispiel: { kaufpreis: '390000', miete: '1350', eigenkapital: '90000', zins: '3,8', laufzeit: '25', bundesland: 'NI' } },
  'wohnen/mietrendite-rechner': { pflicht: ['kaufpreis', 'kaltmiete', 'bundesland'], beispiel: { kaufpreis: '240000', kaltmiete: '11400', bundesland: 'sn', nebenkosten: '900', instandhaltung: '1200' } },
  'wohnen/wie-viel-haus': { pflicht: ['rate', 'eigenkapital', 'zins', 'bundesland'], beispiel: { rate: '1700', eigenkapital: '60000', zins: '3,8', bundesland: 'bb' } },
  'wohnen/tilgungsplan': { pflicht: ['darlehen', 'zins', 'tilgung'], beispiel: { darlehen: '280000', zins: '3,9', tilgung: '2,5', sonder: '3000' } },

  // ENERGIE
  'energie/stromkosten-rechner': { pflicht: ['kwh', 'preis'], beispiel: { kwh: '2800', preis: '34,5' } },
  'energie/heizkosten-rechner': { pflicht: ['traeger', 'verbrauch', 'preis'], beispiel: { traeger: 'fernwaerme', verbrauch: '12000', preis: '14', grundpreis: '350' } },
  'energie/photovoltaik-rechner': { pflicht: ['leistung', 'investition', 'strompreis', 'eigenverbrauch'], beispiel: { leistung: '10', investition: '16500', strompreis: '0,35', eigenverbrauch: '35' } },
  'energie/waermepumpe-rechner': { pflicht: ['flaeche', 'verbrauch', 'gaskosten', 'stromkosten', 'investition'], beispiel: { flaeche: '140', verbrauch: '20000', gaskosten: '11', stromkosten: '29', wp_jahrescope: '3,8', investition: '28000', foerderung: '50' } },
  'energie/stromspeicher-rechner': { pflicht: ['speicher', 'pv_leistung', 'stromverbrauch', 'strompreis'], beispiel: { speicher: '6', pv_leistung: '8', stromverbrauch: '4200', strompreis: '35', speicherkosten: '550' } },
  'energie/solarspeicher-dimensionierung': { pflicht: ['jahresverbrauch', 'pvleistung', 'strompreis', 'preis'], beispiel: { jahresverbrauch: '4500', pvleistung: '8', strompreis: '35', preis: '500' } },
  'energie/co2-einsparung-renovierung': { pflicht: ['wohnflaeche', 'massnahme', 'baujahr'], beispiel: { wohnflaeche: '140', massnahme: 'dach', baujahr: 'vor1979', energiepreis: '12' } },
  'energie/energieausweis-vorberechnung': { pflicht: ['traeger', 'jahr1', 'jahr2', 'jahr3', ['wohnflaeche', 'gnf']], beispiel: { traeger: 'gas', jahr1: '16500', jahr2: '15800', jahr3: '15200', wohnflaeche: '125' } },

  // AUTO
  'auto/kfz-steuer-rechner': {
    pflicht: ['fahrzeugart', 'erstzulassung'],
    // Motorrad und E-Auto kennen keinen CO2-Wert; die Seite blendet die Felder aus.
    pflichtWennSichtbar: ['antrieb', 'hubraum', 'co2', 'schadstoffklasse', 'gesamtgewicht'],
    beispiel: { fahrzeugart: 'pkw', antrieb: 'diesel', erstzulassung: '2021-03-15', hubraum: '1968', co2: '138' },
  },
  'auto/busgeldrechner': {
    pflicht: ['art'],
    pflichtNach: {
      art: {
        geschwindigkeit: ['g-ort', 'g-ueber'],
        rotlicht: ['r-phase'],
        handy: ['h-typ'],
        abstand: ['a-speed', 'a-abstand'],
        alkohol: ['al-promille'],
        parken: ['p-typ'],
      },
    },
    beispiel: { art: 'geschwindigkeit', 'g-ort': 'ausserorts', 'g-ueber': '32' },
    labels: { 'h-typ': 'Handy am Steuer: Art des Verstoßes', 'p-typ': 'Halten und Parken: Art des Verstoßes' },
    knoepfe: [{ param: 'art', typ: 'reiter', label: 'Verstoß', auswahl: '.tab-btn[data-tab]', attribut: 'data-tab' }],
  },
  'auto/leasing-rechner': { pflicht: ['neupreis', 'anzahlung', 'laufzeit', 'restwert', 'zins'], beispiel: { neupreis: '32000', anzahlung: '3000', laufzeit: '36', restwert: '17000', zins: '4,2', km: '10000' } },
  'auto/kfz-versicherung-rechner': { pflicht: ['sparte', 'klasse', 'beitrag', 'entschaedigung'], beispiel: { sparte: 'haftpflicht', klasse: '12', beitrag: '620', entschaedigung: '1800' } },
  'auto/anfahrtskosten-rechner': { pflicht: ['km', 'verbrauch', 'spritpreis'], beispiel: { km: '85', verbrauch: '6,2', spritpreis: '1,79', fahrten: '4' } },
  'auto/elektroauto-tco-rechner': {
    pflicht: ['jahre', 'km', 'b_kaufpreis', 'e_kaufpreis'],
    beispiel: { jahre: '6', km: '18000', b_kaufpreis: '27000', b_restwert: '11000', e_kaufpreis: '34000', e_restwert: '13000' },
    labels: {
      b_kaufpreis: verbrenner('Kaufpreis (€)'), b_restwert: verbrenner('Restwert am Ende (€)'), b_verbrauch: verbrenner('Verbrauch (l/100 km)'),
      b_preis: verbrenner('Energiepreis (€/Liter)'), b_fix: verbrenner('Fixkosten je Jahr (€)'), b_werkstatt: verbrenner('Werkstatt und Reifen je Jahr (€)'),
      e_kaufpreis: eAuto('Kaufpreis (€)'), e_restwert: eAuto('Restwert am Ende (€)'), e_verbrauch: eAuto('Verbrauch (kWh/100 km)'),
      e_preis: eAuto('Energiepreis (€/kWh)'), e_fix: eAuto('Fixkosten je Jahr (€)'), e_werkstatt: eAuto('Werkstatt und Reifen je Jahr (€)'),
    },
  },
  'auto/spritkosten-vergleich': { pflicht: ['km', ['v_benzin', 'v_diesel', 'v_strom']], beispiel: { km: '14000', v_benzin: '6,3', p_benzin: '1,79', v_strom: '17', p_strom: '0,35' } },
  'auto/km-kostenrechner': { pflicht: ['annualKm', 'consumption', 'fuelPrice'], beispiel: { annualKm: '20000', consumption: '6,5', fuelPrice: '1,79', depreciation: '1800', insurance: '720' }, labels: { consumption: 'Verbrauch (Liter oder kWh je 100 km)' } },
  'auto/e-auto-leasing-kostenrechner': { pflicht: ['listenpreis', 'rate', 'laufzeit'], beispiel: { listenpreis: '38000', rate: '279', laufzeit: '24', sonderzahlung: '1500', vertragsKm: '15000', erwarteteKm: '17000' } },
  'auto/unterhaltskosten-auto': { pflicht: ['kaufpreis', 'restwert', 'haltedauer', 'km', 'verbrauch'], beispiel: { kaufpreis: '21000', restwert: '9000', haltedauer: '6', km: '12000', verbrauch: '6,4' } },
  'auto/wartungskosten-auto': { pflicht: ['km'], beispiel: { km: '22000', inspektionBetrag: '450', reifenBetrag: '520' } },

  // VERSICHERUNGEN
  'versicherungen/rechtsschutz-rechner': { pflicht: ['streitwert', 'ausgang', 'beitrag'], beispiel: { streitwert: '8000', ausgang: 'vergleich', beitrag: '280', sb: '250' } },
  'versicherungen/zahnzusatz-rechner': { pflicht: ['gesamt', 'zuschuss', 'prozent', 'beitrag'], beispiel: { gesamt: '2600', zuschuss: '780', prozent: '80', beitrag: '25', monate: '36' } },
  'versicherungen/pflege-rechner': { pflicht: ['brutto', 'kinder'], beispiel: { brutto: '3600', kinder: '2', bundesland: 'SN' } },
  'versicherungen/elementar-rechner': { pflicht: ['schaden', 'summe', 'wert'], beispiel: { schaden: '80000', summe: '350000', wert: '420000', sb: '1000' } },

  // FAMILIE
  'familie/kindergeld-rechner': { pflicht: ['kinder', 'kg-zve'], beispiel: { kinder: '2', 'kg-zve': '95000' } },
  'familie/unterhaltsrechner': { pflicht: ['bundesland', 'alter', 'einkommen', 'kinderanzahl'], beispiel: { bundesland: 'BY', alter: '11', einkommen: '3400', kinderanzahl: '2' } },
  'familie/elterngeld-rechner': { pflicht: ['brutto', 'steuerklasse'], beispiel: { brutto: '3300', steuerklasse: '3', geschwister: 'ja' } },
  'familie/wohngeld-rechner': { pflicht: ['haushalt', 'brutto', 'miete', 'mietstufe'], beispiel: { haushalt: '2', brutto: '1500', miete: '620', mietstufe: '4' } },
  'familie/renten-rechner': { pflicht: ['ep', 'brutto', 'geburtsjahr', 'rentenjahr'], beispiel: { ep: '24,5', brutto: '3600', geburtsjahr: '1978', rentenjahr: '2045' } },
  'familie/rentenpunkte-rechner': { pflicht: ['brutto'], beispiel: { brutto: '52000', jahre: '10' } },
  'familie/mutterschutz-rechner': { pflicht: ['geburtstermin'], beispiel: { geburtstermin: '2027-05-20' } },
  'familie/schwangerschafts-rechner': { pflicht: ['letztePeriode'], beispiel: { letztePeriode: '2026-11-02', netto: '2400' } },
  'familie/betreuungskosten-rechner': { pflicht: ['beitrag', 'zve'], beispiel: { beitrag: '290', kinder: '2', zve: '72000', veranlagung: 'zusammen' } },
  'familie/erbschaftsteuer-rechner': { pflicht: ['nachlass', 'klasse'], beispiel: { nachlass: '620000', klasse: 'I2' } },
  'familie/scheidungskosten-rechner': { pflicht: ['netto'], beispiel: { netto: '5200', anrechte: '3', anwalt: '2' } },
  'familie/ehegattenunterhalt-rechner': { pflicht: ['einkommen1', 'einkommen2', 'art'], beispiel: { einkommen1: '4600', einkommen2: '1300', art: 'trennung', kindesunterhalt: '500' } },
  'familie/bafoeg-rechner': { pflicht: ['wohnen', 'e1', 'st1', 'e2', 'st2'], beispiel: { wohnen: 'auswaerts', e1: '42000', st1: '6000', e2: '15000', st2: '500' } },

  // GESUNDHEIT
  'gesundheit/bmi-rechner': { pflicht: ['gewicht', 'groesse'], beispiel: { gewicht: '82,5', groesse: '181' } },
  'gesundheit/kalorien-rechner': { pflicht: ['geschlecht', 'alter', 'gewicht', 'groesse'], beispiel: { geschlecht: 'f', alter: '42', gewicht: '68', groesse: '169', aktivitaet: '1.55' } },
  'gesundheit/promille-rechner': {
    pflicht: ['gewicht', 'geschlecht', 'stunden', ['bier', 'wein', 'sekt', 'schnaps']],
    beispiel: { gewicht: '80', geschlecht: 'm', stunden: '3', bier: '3', schnaps: '1' },
    knoepfe: [
      { param: 'bier', typ: 'klicks', label: 'Anzahl Bier (0,5 l, 5 %)', auswahl: '.vorlage-btn[data-menge="500"]', max: 20 },
      { param: 'wein', typ: 'klicks', label: 'Anzahl Wein (0,2 l, 12 %)', auswahl: '.vorlage-btn[data-menge="200"]', max: 20 },
      { param: 'sekt', typ: 'klicks', label: 'Anzahl Sekt (0,1 l, 11 %)', auswahl: '.vorlage-btn[data-menge="100"]', max: 20 },
      { param: 'schnaps', typ: 'klicks', label: 'Anzahl Schnaps (4 cl, 40 %)', auswahl: '.vorlage-btn[data-menge="40"]', max: 20 },
    ],
  },

  // BOOT
  'boot/bootstrailer-fuehrerschein': { pflicht: ['zugfahrzeug', 'anhaenger', 'anhaengelast', 'leermasse'], beispiel: { zugfahrzeug: '2400', anhaenger: '1800', anhaengelast: '2000', leermasse: '1750' } },
  'boot/spritverbrauch-boot': { pflicht: ['tank', ['verbrauch', 'ps'], 'speed'], beispiel: { tank: '150', verbrauch: '14', speed: '8', preis: '2,05' } },
  'boot/ankerkette-rechner': { pflicht: ['tiefe', 'material', 'lage'], beispiel: { tiefe: '7', bughoehe: '1,2', material: 'kette', lage: 'ruhig' } },
  'boot/rumpfgeschwindigkeit': { pflicht: ['lwl'], beispiel: { lwl: '10,5' } },
};
