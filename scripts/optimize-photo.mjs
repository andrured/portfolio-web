#!/usr/bin/env node
// Genera las variantes optimizadas de la foto del perfil (profile.yaml › photo.name):
// lee el original de media-src/<name>.jpg|jpeg|png (gitignored: puede traer EXIF) y escribe en
// public/img/ un recorte cuadrado (cara y hombros) en los anchos de PHOTO_WIDTHS, en AVIF y WebP.
// sharp no copia metadatos (EXIF, ICC, XMP) salvo que se pida con withMetadata(): no se pide.
// Nunca borra ni modifica el original. Uso: npm run optimize:photo
//
// Node >= 22.18 importa los esquemas .ts directamente (type stripping).
import { access, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { PHOTO_WIDTHS, photoVariants, profileSchema } from '../src/content/profile.schema.ts';

/** Recorte cuadrado para un retrato vertical: lado = 72 % del ancho, centrado, desde el 7 % superior. */
const CROP = { side: 0.72, top: 0.07 };
const QUALITY = { avif: 55, webp: 80 };

let sharp;
try {
  ({ default: sharp } = await import('sharp'));
} catch {
  console.error(
    '✖ Falta la dependencia "sharp". Instálala con: npm install --save-dev --save-exact sharp',
  );
  process.exit(1);
}

const root = new URL('../', import.meta.url);
const profile = profileSchema.parse(
  parse(await readFile(new URL('src/content/profile.yaml', root), 'utf8')),
);
// sharp solo acepta rutas como string (no objetos URL): se convierten con fileURLToPath.
const publicPath = (file) => fileURLToPath(new URL(`public/${file}`, root));

const { name } = profile.photo;
let src;
for (const ext of ['jpg', 'jpeg', 'png']) {
  const candidate = fileURLToPath(new URL(`media-src/${name}.${ext}`, root));
  if (
    await access(candidate).then(
      () => true,
      () => false,
    )
  ) {
    src = candidate;
    break;
  }
}
if (!src) {
  console.error(`✖ No encuentro el original: media-src/${name}.jpg|jpeg|png`);
  process.exit(1);
}

const { width, height } = await sharp(src).metadata();
const side = Math.min(Math.round(width * CROP.side), height);
const region = {
  left: Math.round((width - side) / 2),
  top: Math.min(Math.round(height * CROP.top), height - side),
  width: side,
  height: side,
};

const outputs = photoVariants(name);
for (const file of outputs) {
  const [, w, ext] = /-(\d+)\.(avif|webp)$/.exec(file);
  if (!PHOTO_WIDTHS.includes(Number(w))) continue;
  const pipeline = sharp(src).rotate().extract(region).resize(Number(w), Number(w));
  const out =
    ext === 'avif'
      ? pipeline.avif({ quality: QUALITY.avif })
      : pipeline.webp({ quality: QUALITY.webp });
  const info = await out.toFile(publicPath(file));
  console.log(
    `✔ public/${file} (${info.width}×${info.height}, ${(info.size / 1024).toFixed(1)} kB)`,
  );
}
