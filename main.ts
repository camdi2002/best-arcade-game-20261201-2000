// SOLSTICE LANCE — make.fun Best Arcade Game entry (Node 22, standard library only).
// Copies static offline game/ and screenshots/ to the output directory and writes
// a deterministic dossier.json via the vendored makefun-game.ts library.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyGameArtifacts(sourceRoot: string, destinationDir: string): void {
  mkdirSync(destinationDir, { recursive: true });
  cpSync(join(sourceRoot, 'game'), join(destinationDir, 'game'), { recursive: true });

  const screenshotsTarget = join(destinationDir, 'screenshots');
  mkdirSync(screenshotsTarget, { recursive: true });
  const screenshotsSource = join(sourceRoot, 'screenshots');
  if (existsSync(screenshotsSource)) {
    cpSync(screenshotsSource, screenshotsTarget, { recursive: true });
  }
}

function packageDossier(destinationDir: string): void {
  try {
    const dossierPayload = buildDossier(destinationDir, GATE_CAPS);
    writeFileSync(join(destinationDir, 'dossier.json'), dossierPayload);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`SOLSTICE LANCE dossier packaging refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

copyGameArtifacts(REPO_ROOT, OUTPUT_DIR);
packageDossier(OUTPUT_DIR);
