// Ember Sigils — Duel of Four Suits: hand-in program (Node 22, stdlib only).
// The game is the static site under game/ (index.html plus ES modules, no
// network, no build step). This program copies game/ and screenshots/ to
// /output and writes /output/dossier.json with the vendored make.fun
// library, exactly the hand-in the kit asks for. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play it locally with `node serve.ts` (serves game/ on port 8080).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy the playable game and its screenshots verbatim; the dossier is
// derived from those copies, so what the judge reads is what ships.
mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: dossier text budget, at most four
// screenshots of 256 KiB, and the game tree limits that share /output's
// own entry and size ceilings.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log('Ember Sigils handed in: game/, screenshots/ and dossier.json written to ' + outDir);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from us, so a local run is where a
  // refusal is read: name it plainly and fail the run.
  console.error('main.ts: no dossier.json written: ' + err.message);
  console.error('Check screenshots/ holds 3-4 JPEG/PNG renders (each <= 256 KiB) and game/index.html exists.');
  process.exitCode = 1;
}
