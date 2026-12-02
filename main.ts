// main.ts — hands in the Nova Harvest arcade game.
//
// Copies game/ and screenshots/ from this repository to the output directory
// and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22 standard library only; no network. Two runs write the same bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Empty the output directory's contents, never the directory itself. */
function emptyDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main(): void {
  emptyDir(OUTPUT);
  const gameSrc = join(ROOT, 'game');
  const shotsSrc = join(ROOT, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('game/: no such directory in this repository');
  if (!existsSync(shotsSrc)) throw new Error('screenshots/: no such directory in this repository');
  cpSync(gameSrc, join(OUTPUT, 'game'), { recursive: true });
  cpSync(shotsSrc, join(OUTPUT, 'screenshots'), { recursive: true });
  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  };
  const dossier = buildDossier(OUTPUT, caps);
  writeFileSync(join(OUTPUT, 'dossier.json'), dossier);
  // Self-check: the dossier on disk must equal a fresh build from the same output.
  const rebuilt = buildDossier(OUTPUT, caps);
  if (dossier.length !== rebuilt.length || !dossier.every((b, i) => b === rebuilt[i])) {
    throw new Error('dossier.json does not match a fresh buildDossier call');
  }
}

main();
