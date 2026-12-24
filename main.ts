// Meridian Zero submission packager (Node 22+, stdlib only).
// Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output) and emits deterministic dossier.json.

import { cpSync, existsSync, lstatSync, mkdirSync, openSync, closeSync, readdirSync, readSync, rmSync, writeFileSync } from 'node:fs';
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
const TARGET_OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function mirrorFolder(srcDir: string, dstDir: string): void {
  if (existsSync(dstDir)) rmSync(dstDir, { recursive: true, force: true });
  mkdirSync(dstDir, { recursive: true });
  if (existsSync(srcDir)) cpSync(srcDir, dstDir, { recursive: true });
}

function diagnoseViolations(outputRoot: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameRoot = join(outputRoot, 'game');
  if (!existsSync(gameRoot) || !lstatSync(gameRoot).isDirectory()) {
    problems.push('game/ directory is missing');
  } else {
    let entryCount = 0;
    let totalBytes = 0;
    let foundIndex = false;
    const queue = [''];
    while (queue.length > 0) {
      const rel = queue.pop()!;
      const abs = rel ? join(gameRoot, rel) : gameRoot;
      for (const item of readdirSync(abs, { withFileTypes: true })) {
        const relPath = rel ? `${rel}/${item.name}` : item.name;
        entryCount++;
        if (Buffer.byteLength(relPath, 'utf8') > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          problems.push(`game/${relPath} exceeds max path byte length`);
        }
        const stat = lstatSync(join(gameRoot, relPath));
        if (stat.isDirectory()) {
          queue.push(relPath);
        } else if (stat.isFile()) {
          totalBytes += stat.size;
          if (relPath === 'index.html') {
            foundIndex = true;
            if (stat.size > INDEX_HTML_MAX_BYTES) problems.push(`game/index.html is ${stat.size} bytes`);
          }
        } else {
          problems.push(`game/${relPath} must be a regular file or directory`);
        }
      }
    }
    if (!foundIndex) problems.push('game/index.html is missing');
    if (entryCount > (caps.game_max_files ?? Infinity)) problems.push(`game/ has ${entryCount} entries`);
    if (totalBytes > (caps.game_max_bytes ?? Infinity)) problems.push(`game/ totals ${totalBytes} bytes`);
  }

  const shotsRoot = join(outputRoot, 'screenshots');
  const maxImages = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxImageBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsRoot) || !lstatSync(shotsRoot).isDirectory()) {
    problems.push('screenshots/ directory is missing');
  } else {
    const files = readdirSync(shotsRoot, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (files.length < 3 || files.length > maxImages) {
      problems.push(`screenshots/ has ${files.length} files (need 3..${maxImages})`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const file of files) {
      const full = join(shotsRoot, file);
      const bytes = lstatSync(full).size;
      if (bytes > maxImageBytes) problems.push(`screenshots/${file} is ${bytes} bytes (max ${maxImageBytes})`);
      const header = Buffer.alloc(8);
      const fd = openSync(full, 'r');
      try {
        readSync(fd, header, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const validPng = header.equals(pngMagic);
      const validJpg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      if (!validPng && !validJpg) problems.push(`screenshots/${file} is not a valid PNG or JPEG`);
    }
  }
  return problems;
}

function runPackager(): void {
  mkdirSync(TARGET_OUT, { recursive: true });
  mirrorFolder(join(REPO_ROOT, 'game'), join(TARGET_OUT, 'game'));
  mirrorFolder(join(REPO_ROOT, 'screenshots'), join(TARGET_OUT, 'screenshots'));

  try {
    const dossierBytes = buildDossier(TARGET_OUT, GATE_CAPS);
    writeFileSync(join(TARGET_OUT, 'dossier.json'), dossierBytes);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts refused build: ${err.message}`);
    for (const line of diagnoseViolations(TARGET_OUT, GATE_CAPS)) {
      console.error(`  - ${line}`);
    }
    process.exitCode = 1;
  }
}

runPackager();
