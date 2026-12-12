// Utilidades compartidas por capture-preview.mjs y render-cover.mjs.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const VIEWPORT = { width: 1280, height: 800 };
/** Límite por archivo publicado (AVIF, WebP y WebM). */
export const MAX_BYTES = 300 * 1024;

const require = createRequire(import.meta.url);
const run = promisify(execFile);

/** Mismo formato que `id` en entries.schema.ts. */
export function assertId(id) {
  if (!id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
    fail('--id es obligatorio y debe ser kebab-case');
  return id;
}

/** Solo https (y http://localhost para probar un dev server), sin credenciales embebidas. */
export function assertUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    fail(`--url no es una URL válida: ${value}`);
  }
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !local) fail('--url debe ser https:// (o http://localhost)');
  if (url.username || url.password) fail('--url no puede llevar usuario ni contraseña');
  return url;
}

export function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

export const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;

export async function outDir(dir) {
  const abs = dir ? resolve(dir) : join(ROOT, 'public', 'previews');
  await mkdir(abs, { recursive: true });
  return abs;
}

/**
 * Lanza Chromium para Playwright. Usa el Chrome instalado (`channel: 'chrome'`) para no tener que
 * descargar navegadores; si no está, cae al Chromium de Playwright (`npx playwright install chromium`).
 * PW_CHANNEL permite forzar otro canal (p. ej. `msedge`) o `bundled`.
 */
export async function launchBrowser() {
  const { chromium } = await import('playwright');
  const channel = process.env.PW_CHANNEL ?? 'chrome';
  if (channel !== 'bundled') {
    try {
      return await chromium.launch({ channel });
    } catch {
      console.warn(`⚠ No pude abrir el canal "${channel}"; uso el Chromium de Playwright.`);
    }
  }
  return chromium.launch();
}

/**
 * Codifica una imagen en AVIF y WebP sin metadatos (sharp no los copia salvo withMetadata()),
 * bajando la calidad hasta que cada archivo pese ≤ MAX_BYTES.
 */
export async function writeImages(input, base) {
  const { default: sharp } = await import('sharp');
  const results = [];
  for (const [ext, start] of [
    ['avif', 60],
    ['webp', 82],
  ]) {
    let quality = start;
    let buffer;
    for (;;) {
      const pipeline = sharp(input).resize(VIEWPORT.width, VIEWPORT.height, { fit: 'cover' });
      buffer = await (
        ext === 'avif'
          ? pipeline.avif({ quality, effort: 6 })
          : pipeline.webp({ quality, effort: 6 })
      ).toBuffer();
      if (buffer.length <= MAX_BYTES || quality <= 20) break;
      quality -= 8;
    }
    if (buffer.length > MAX_BYTES)
      fail(`${base}.${ext} pesa ${kb(buffer.length)} (> ${kb(MAX_BYTES)})`);
    const file = `${base}.${ext}`;
    await writeFile(file, buffer);
    results.push({ file, bytes: buffer.length, quality });
  }
  return results;
}

/** ffmpeg que descarga Playwright (trae libvpx-vp9). FFMPEG_PATH permite usar otro. */
export function ffmpegPath() {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  const browsers = require(
    join(dirname(require.resolve('playwright-core/package.json')), 'browsers.json'),
  );
  const { revision } = browsers.browsers.find((b) => b.name === 'ffmpeg');
  const cache =
    process.env.PLAYWRIGHT_BROWSERS_PATH ??
    (process.platform === 'win32'
      ? join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'ms-playwright')
      : process.platform === 'darwin'
        ? join(homedir(), 'Library', 'Caches', 'ms-playwright')
        : join(homedir(), '.cache', 'ms-playwright'));
  const exe = { win32: 'ffmpeg-win64.exe', darwin: 'ffmpeg-mac', linux: 'ffmpeg-linux' }[
    process.platform
  ];
  const path = join(cache, `ffmpeg-${revision}`, exe);
  if (!existsSync(path))
    fail(`No encuentro ffmpeg en ${path}. Corre: npx playwright install ffmpeg`);
  return path;
}

/**
 * Recorta [start, start+duration] del video grabado y lo recodifica a VP9 sin audio ni metadatos,
 * bajando el bitrate hasta que pese ≤ MAX_BYTES.
 */
export async function encodeWebm(input, output, { start, duration }) {
  const ffmpeg = ffmpegPath();
  for (const kbps of [320, 260, 200, 150, 110]) {
    await run(ffmpeg, [
      '-y',
      '-ss',
      start.toFixed(2),
      '-i',
      input,
      '-t',
      String(duration),
      '-an',
      '-map_metadata',
      '-1',
      '-c:v',
      'libvpx-vp9',
      '-b:v',
      `${kbps}k`,
      '-maxrate',
      `${kbps}k`,
      '-bufsize',
      `${kbps * 2}k`,
      '-deadline',
      'good',
      '-row-mt',
      '1',
      output,
    ]);
    const { size } = await stat(output);
    if (size <= MAX_BYTES) return { file: output, bytes: size, kbps };
  }
  fail(`${output} sigue pesando más de ${kb(MAX_BYTES)}`);
}

/** Lee un archivo como data URL (fuentes embebidas en la plantilla de la portada). */
export async function dataUrl(path, mime) {
  return `data:${mime};base64,${(await readFile(path)).toString('base64')}`;
}
