// Weiche für Ergebnis-Links. Läuft vor dem CDN-Cache: Der berücksichtigt
// Query-Parameter bei statischen Seiten nicht zuverlässig, und Weiterleitungen in
// netlify.toml greifen nur bei exakt den genannten Parametern.
//
// Ohne bekannten Rechenwert (auch bei utm_source oder gclid) passiert hier
// nichts, und Netlify liefert die statische Seite aus.
import { normalisiere } from '../../public/scripts/link-werte.js';
import { PARAMETER } from '../generiert/parameter.js';

export default (request) => {
  // Als config.method nicht möglich: Netlify lässt HEAD dort nicht zu.
  if (!['GET', 'HEAD'].includes(request.method)) return undefined;
  const url = new URL(request.url);
  const pfad = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
  if (url.search === '' || !Object.hasOwn(PARAMETER, pfad)) return undefined;
  const hatRechenwert = [...url.searchParams.keys()].some((name) => PARAMETER[pfad].includes(normalisiere(name)));
  return hatRechenwert ? new URL(`/ergebnis-intern${pfad}${url.search}`, url) : undefined;
};

export const config = {
  path: ['/geld/*', '/wohnen/*', '/energie/*', '/auto/*', '/familie/*', '/gesundheit/*', '/versicherungen/*', '/boot/*'],
};
