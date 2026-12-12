#!/usr/bin/env node
// Genera el preview de una entrada a partir de su demo desplegada:
//   public/previews/<id>.avif y .webp  → screenshot 1280×800 del inicio de la página
//   public/previews/<id>.webm          → 6 s de scroll suave (VP9, sin audio)
// Cada archivo pesa ≤ 300 KB y no lleva metadatos.
//
// Uso: npm run capture:preview -- --url https://demo.example.com --id mi-proyecto [--out <dir>]
//      [--duration 6] [--no-video]
// Requiere Chrome instalado (o `npx playwright install chromium` y PW_CHANNEL=bundled).
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import {
  assertId,
  assertUrl,
  encodeWebm,
  fail,
  kb,
  launchBrowser,
  outDir,
  VIEWPORT,
  writeImages,
} from './lib/media.mjs';

const { values } = parseArgs({
  options: {
    url: { type: 'string' },
    id: { type: 'string' },
    out: { type: 'string' },
    duration: { type: 'string', default: '6' },
    'no-video': { type: 'boolean', default: false },
  },
});

const url = assertUrl(values.url ?? '');
const id = assertId(values.id);
const duration = Number(values.duration);
if (!(duration > 0 && duration <= 15)) fail('--duration debe estar entre 0 y 15 s');

const dir = await outDir(values.out);
const base = join(dir, id);
const videoDir = await mkdtemp(join(tmpdir(), 'capture-preview-'));

const browser = await launchBrowser();
try {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
    ...(values['no-video'] ? {} : { recordVideo: { dir: videoDir, size: VIEWPORT } }),
  });
  const recordingStarted = Date.now();
  const page = await context.newPage();
  await page.goto(url.href, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);

  // 1. Screenshot del inicio de la página.
  const png = await page.screenshot({ type: 'png' });
  for (const r of await writeImages(png, base))
    console.log(`✔ ${r.file} (${kb(r.bytes)}, q${r.quality})`);

  // 2. Video: scroll suave (ease-in-out) desde arriba durante `duration` segundos.
  if (!values['no-video']) {
    const scrollStart = (Date.now() - recordingStarted) / 1000;
    await page.evaluate(
      (ms) =>
        new Promise((resolve) => {
          const max = Math.min(
            document.documentElement.scrollHeight - innerHeight,
            innerHeight * 4,
          );
          const t0 = performance.now();
          const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
          const step = (now) => {
            const t = Math.min(1, (now - t0) / ms);
            scrollTo(0, max * ease(t));
            if (t < 1) requestAnimationFrame(step);
            else resolve();
          };
          requestAnimationFrame(step);
        }),
      duration * 1000,
    );
    // Margen: el video empieza a grabar un poco después de recordingStarted y el final se pierde al cerrar.
    await page.waitForTimeout(1500);
    const video = page.video();
    await context.close(); // cierra y termina de escribir el video
    const r = await encodeWebm(await video.path(), `${base}.webm`, {
      start: scrollStart,
      duration,
    });
    console.log(`✔ ${r.file} (${kb(r.bytes)}, ${r.kbps} kbps)`);
  } else {
    await context.close();
  }
} finally {
  await browser.close();
  await rm(videoDir, { recursive: true, force: true });
}
