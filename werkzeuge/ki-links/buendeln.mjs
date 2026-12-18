// Aus jeder Rechnerseite ein Modul für die Netlify Function machen: HTML, Felder
// und das Seitenskript samt Rechenmodulen, gekapselt in einer Funktion.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';

/** Alles, was die Seitenskripte aus dem Browser brauchen, kommt als Argument herein. */
export const UMGEBUNG = ['document', 'window', 'localStorage', 'navigator', 'Event', 'setTimeout', 'requestAnimationFrame'];

const IMPORT = /import\(\s*window\.__base\s*\+\s*'(scripts\/[^']+)'\s*\)/g;

/** Das eine Inline-Skript, das die Felder des Rechners liest. */
export function findeRechenskript(pfad, html) {
  const skripte = [...html.matchAll(/<script(?![^>]*(?:ld\+json|\bsrc=))[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const ids = [...html.matchAll(/<(?:input|select)\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
  const treffer = skripte.filter((s) => ids.some((id) => s.includes(`'${id}'`) || s.includes(`"${id}"`)));
  if (treffer.length !== 1) throw new Error(`${pfad}: ${treffer.length} Rechenskripte gefunden, erwartet genau eines`);
  return treffer[0];
}

async function kapsele(pfad, skript, distOrdner) {
  const code = skript.replace(IMPORT, (_, datei) => `import(${JSON.stringify(`./${datei}`)})`);
  if (/import\(\s*window/.test(code)) throw new Error(`${pfad}: import() in unbekannter Schreibweise`);
  const { outputFiles } = await build({
    stdin: { contents: `export async function starte() {\n${code}\n}`, resolveDir: distOrdner, sourcefile: `${pfad}.js` },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'seite',
    platform: 'neutral',
    charset: 'utf8',
    legalComments: 'none',
    logLevel: 'error',
  });
  return `export function starte({ ${UMGEBUNG.join(', ')} }) {\n${outputFiles[0].text}\nreturn seite.starte();\n}`;
}

/**
 * @param {{rechner: object, html: string, skript: string}[]} seiten
 * @param {{distOrdner: string, zielOrdner: string}} orte
 */
export async function schreibeModule(seiten, { distOrdner, zielOrdner }) {
  await rm(zielOrdner, { recursive: true, force: true });
  await mkdir(path.join(zielOrdner, 'seiten'), { recursive: true });
  const dateiname = (pfad) => `${pfad.replace('/', '_')}.mjs`;

  await Promise.all(seiten.map(async ({ rechner, html, skript }) => {
    const inhalt = [
      `export const html = ${JSON.stringify(html)};`,
      `export const skript = ${JSON.stringify(skript)};`,
      `export const rechner = ${JSON.stringify(rechner)};`,
      await kapsele(rechner.pfad, skript, distOrdner),
    ].join('\n');
    await writeFile(path.join(zielOrdner, 'seiten', dateiname(rechner.pfad)), `${inhalt}\n`);
  }));

  const lader = seiten.map(({ rechner }) => `  '/${rechner.pfad}/': () => import('./seiten/${dateiname(rechner.pfad)}'),`);
  await writeFile(path.join(zielOrdner, 'seiten.mjs'), `export const SEITEN = {\n${lader.join('\n')}\n};\n`);

  const parameter = Object.fromEntries(seiten.map(({ rechner }) => [`/${rechner.pfad}/`, rechner.felder.map((f) => f.param.toLowerCase())]));
  await writeFile(path.join(zielOrdner, 'parameter.js'), `export const PARAMETER = ${JSON.stringify(parameter, null, 1)};\n`);
}
