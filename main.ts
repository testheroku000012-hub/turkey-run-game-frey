// Gobble Run — the entrypoint the grader runs (Node 22, standard library
// only). It hands the game in: every file under this repository's game/ and
// screenshots/ is copied into the output directory, then dossier.json is
// written there with the vendored make.fun library, which summarises the
// game for the judge. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output, so `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` checks
// the same hand-in locally. The program runs twice and must write the same
// bytes both times, so the copy below is a plain recursive copy in a fixed
// order and the dossier is a pure function of the files it reads.

import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy a directory tree in sorted order, files then subdirectories. */
function copyTree(source, target) {
  mkdirSync(target, { recursive: true });
  const entries = readdirSync(source).sort();
  for (const name of entries) {
    const from = join(source, name);
    const to = join(target, name);
    if (statSync(from).isDirectory()) copyTree(from, to);
    else copyFileSync(from, to);
  }
}

copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
} else {
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps: the dossier text is capped at 160 KiB, at most 4
// screenshots of at most 256 KiB each, and game/ at most 993 files and
// 48 MiB in all. These numbers mirror the gate so a local run refuses
// exactly what the grader would refuse.
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
