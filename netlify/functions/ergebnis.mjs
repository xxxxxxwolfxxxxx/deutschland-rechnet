// Ergebnis-Links: rechnet /auto/km-kostenrechner/?annualKm=20000&… auf dem Server.
// Aufgerufen wird sie nur über netlify/edge-functions/ergebnis-weiche.js.
import { SEITEN } from '../generiert/seiten.mjs';
import { rendereErgebnis } from '../lib/ergebnis-rendern.mjs';

// Fristen und Schwangerschaftswochen zählen nach deutschem Kalendertag.
process.env.TZ = 'Europe/Berlin';

const PRAEFIX = '/ergebnis-intern';

const KOPFZEILEN = {
  'Content-Type': 'text/html; charset=utf-8',
  // Persönliche Werte: weder im CDN noch im Browser ablegen. Damit kann auch nie
  // das Ergebnis eines anderen Links aus dem Cache kommen.
  'Cache-Control': 'no-store',
  'Netlify-CDN-Cache-Control': 'no-store',
  // Die Adresse mit den Werten nicht an andere Websites weitergeben.
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
};

export default async (request) => {
  const url = new URL(request.url);
  const pfad = url.pathname.slice(PRAEFIX.length);
  if (!Object.hasOwn(SEITEN, pfad)) return new Response('Nicht gefunden', { status: 404 });

  const seite = await SEITEN[pfad]();
  try {
    const { html } = await rendereErgebnis(seite, url.searchParams);
    return new Response(html, { headers: KOPFZEILEN });
  } catch (fehler) {
    // Nur Seite und Fehlerart protokollieren, nie die Adresse mit den Werten.
    console.error('Ergebnis-Link fehlgeschlagen:', pfad, fehler?.name);
    return new Response('Das Ergebnis konnte nicht berechnet werden. Bitte den Rechner ohne Werte in der Adresse öffnen.', {
      status: 500,
      headers: { ...KOPFZEILEN, 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
};

export const config = {
  path: '/ergebnis-intern/*',
  method: ['GET', 'HEAD'],
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
