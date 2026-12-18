// Astro-Integration: macht die Rechner nach dem Build per Link bedienbar.
// Ablauf und Gründe: docs/superpowers/specs/2026-12-18-ki-bedienbarkeit-design.md
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { RECHNER_LINKS } from '../../src/data/rechner-links.mjs';
import { findeRechenskript, schreibeModule } from './buendeln.mjs';
import { liesRechner } from './katalog.mjs';
import { anleitungHtml, llmsText } from './texte.mjs';

const SITE = 'https://deutschland-rechnet.de';
const PLATZHALTER = /<div data-link-anleitung[^>]*><\/div>/g;
const WURZEL = fileURLToPath(new URL('../../', import.meta.url));

/** calculators.ts ist TypeScript und wird hier außerhalb von Astro gebraucht. */
async function ladeRegister() {
  const { outputFiles } = await build({ entryPoints: [path.join(WURZEL, 'src/data/calculators.ts')], bundle: true, write: false, format: 'esm' });
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
}

async function bereiteSeite(distOrdner, eintrag) {
  const pfad = `${eintrag.category}/${eintrag.slug}`;
  const angaben = RECHNER_LINKS[pfad];
  if (!angaben) throw new Error(`${pfad} fehlt in src/data/rechner-links.mjs`);
  const datei = path.join(distOrdner, pfad, 'index.html');
  const roh = await readFile(datei, 'utf8');
  const skript = findeRechenskript(pfad, roh);
  const rechner = { ...liesRechner(pfad, roh, skript, angaben), titel: eintrag.title, beschreibung: eintrag.description };
  if ((roh.match(PLATZHALTER) ?? []).length !== 1) throw new Error(`${pfad}: Platzhalter für die Anleitung fehlt`);
  const html = roh.replace(PLATZHALTER, () => anleitungHtml(rechner));
  await writeFile(datei, html);
  return { rechner, html, skript };
}

export function kiLinks() {
  return {
    name: 'ki-links',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const distOrdner = fileURLToPath(dir);
        const { CALCULATORS, CATEGORIES, LIVE_CALCULATOR_COUNT } = await ladeRegister();
        const seiten = await Promise.all(CALCULATORS.filter((c) => c.live).map((c) => bereiteSeite(distOrdner, c)));
        await schreibeModule(seiten, { distOrdner, zielOrdner: path.join(WURZEL, 'netlify/generiert') });
        const bereiche = Object.fromEntries(Object.entries(CATEGORIES).map(([id, c]) => [id, c.label]));
        await writeFile(
          path.join(distOrdner, 'llms.txt'),
          llmsText(seiten.map((s) => s.rechner), { site: SITE, anzahl: LIVE_CALCULATOR_COUNT, bereiche }),
        );
        logger.info(`${seiten.length} Rechner per Link bedienbar, llms.txt geschrieben`);
      },
    },
  };
}
