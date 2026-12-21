/**
 * Cloudburst Mail — make.fun Entrypoint
 *
 * Packages the self-contained offline 3D seaplane flight game (`game/`) and its
 * four WebGL2 showcase screenshots (`screenshots/`, cover-first) into the target
 * output directory, validates the offline dual-file Three.js bundle and module
 * inventory, and builds `dossier.json` via the unmodified vendored helper.
 *
 * Local preview: `node serve.ts` -> http://localhost:8080
 * Local build:   `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
 */

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const REQUIRED_OFFLINE_FILES = [
  'game/index.html',
  'game/vendor/three.module.min.js',
  'game/vendor/three.core.min.js',
  'game/src/main.js',
  'game/src/config.js',
  'game/src/physics.js',
  'game/src/world.js',
  'game/src/assets.js',
  'game/src/living.js',
  'game/src/fleet.js',
  'game/src/optimizer.js',
  'game/src/catalog.js',
  'game/src/maps/japan.js',
  'game/src/maps/paris.js',
  'game/src/maps/fjord.js',
  'game/src/aircraft.js',
  'game/src/textures.js',
  'game/src/shaders.js',
  'game/src/hud.js',
  'game/src/audio.js',
  'game/src/vfx.js',
  'game/src/random.js',
] as const;

const FLIGHT_DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

function verifyOfflineFlightTree(rootDir: string): void {
  const missing = REQUIRED_OFFLINE_FILES.filter((rel) => !existsSync(join(rootDir, rel)));
  if (missing.length > 0) {
    throw new Error(`Cloudburst Mail offline bundle incomplete; missing: ${missing.join(', ')}`);
  }
}

function stageFlightSubmission(srcRoot: string, dstRoot: string): void {
  mkdirSync(dstRoot, { recursive: true });
  cpSync(join(srcRoot, 'game'), join(dstRoot, 'game'), { recursive: true });

  const dstShots = join(dstRoot, 'screenshots');
  mkdirSync(dstShots, { recursive: true });
  const srcShots = join(srcRoot, 'screenshots');
  if (existsSync(srcShots)) {
    cpSync(srcShots, dstShots, { recursive: true });
  }
}

function inspectImageMagic(filePath: string): 'png' | 'jpeg' | 'unknown' {
  const header = Buffer.alloc(8);
  const fd = openSync(filePath, 'r');
  try {
    readSync(fd, header, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (header.equals(pngSig)) return 'png';
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) return 'jpeg';
  return 'unknown';
}

function auditOutputViolations(targetDir: string, caps: DossierCaps): string[] {
  const issues: string[] = [];
  const fmt = (val: number): string => val.toLocaleString('en-US');

  const gameRoot = join(targetDir, 'game');
  if (!existsSync(gameRoot) || !lstatSync(gameRoot).isDirectory()) {
    issues.push('dossier: game/ directory is missing');
  } else {
    const queue = [''];
    let entryCount = 0;
    let totalBytes = 0;
    let indexBytes: number | null = null;

    while (queue.length > 0) {
      const rel = queue.pop()!;
      const absDir = rel === '' ? gameRoot : join(gameRoot, rel);
      for (const item of readdirSync(absDir, { withFileTypes: true })) {
        const relPath = rel === '' ? item.name : `${rel}/${item.name}`;
        const byteLen = Buffer.byteLength(relPath);
        const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
        if (byteLen > maxPath) {
          issues.push(`dossier cap: game/${relPath} path length ${fmt(byteLen)} > ${fmt(maxPath)}`);
        }
        entryCount += 1;
        const stat = lstatSync(join(gameRoot, relPath));
        if (stat.isDirectory()) {
          queue.push(relPath);
        } else if (stat.isFile()) {
          totalBytes += stat.size;
          if (relPath === 'index.html') indexBytes = stat.size;
        } else {
          issues.push(`dossier: game/${relPath} must be a regular file or directory`);
        }
      }
    }

    if (entryCount > (caps.game_max_files ?? Infinity)) {
      issues.push(`dossier cap: game/ contains ${fmt(entryCount)} entries (limit ${fmt(caps.game_max_files!)})`);
    }
    if (totalBytes > (caps.game_max_bytes ?? Infinity)) {
      issues.push(`dossier cap: game/ total ${fmt(totalBytes)} bytes (limit ${fmt(caps.game_max_bytes!)})`);
    }
    if (indexBytes === null) {
      issues.push('dossier: game/index.html not found');
    } else if (indexBytes > INDEX_HTML_MAX_BYTES) {
      issues.push(`dossier cap: game/index.html is ${fmt(indexBytes)} bytes (limit ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotsRoot = join(targetDir, 'screenshots');
  const maxImages = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsRoot) || !lstatSync(shotsRoot).isDirectory()) {
    issues.push('dossier: screenshots/ directory is missing');
  } else {
    const names = readdirSync(shotsRoot, { withFileTypes: true })
      .filter((d) => d.isFile() && !d.name.startsWith('.'))
      .map((d) => d.name)
      .sort();
    if (names.length === 0) issues.push('dossier: screenshots/ has no images');
    if (names.length > maxImages) {
      issues.push(`dossier cap: screenshots/ has ${fmt(names.length)} images (limit ${fmt(maxImages)})`);
    }
    for (const fileName of names) {
      const fullPath = join(shotsRoot, fileName);
      const size = lstatSync(fullPath).size;
      if (size > maxBytes) {
        issues.push(`dossier cap: screenshots/${fileName} is ${fmt(size)} bytes (limit ${fmt(maxBytes)})`);
      }
      if (inspectImageMagic(fullPath) === 'unknown') {
        issues.push(`dossier: screenshots/${fileName} is not a valid PNG or JPEG`);
      }
    }
  }

  return issues;
}

verifyOfflineFlightTree(REPO_ROOT);
stageFlightSubmission(REPO_ROOT, OUTPUT_DIR);

try {
  const dossierJson = buildDossier(OUTPUT_DIR, FLIGHT_DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierJson);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  const problems = auditOutputViolations(OUTPUT_DIR, FLIGHT_DOSSIER_CAPS);
  const details = problems.length > 0 ? `\n  ${problems.join('\n  ')}` : '';
  console.error(`Cloudburst Mail dossier refusal: ${error.message}${details}`);
  process.exitCode = 1;
}
