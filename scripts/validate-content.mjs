#!/usr/bin/env node
// Valida src/content/entries.yaml y profile.yaml contra sus esquemas Zod, comprueba que existan
// los archivos referenciados y cruza los tags de skills con los de entries.
//
// Placeholders TODO: avisan por defecto (local, CI de PRs) y FALLAN en modo estricto, que se activa:
//   - en Amplify, que define AWS_BRANCH en cada build
//     (https://docs.aws.amazon.com/amplify/hosting/userguide/environment-variables.html);
//   - con STRICT_CONTENT=1, para cualquier otro entorno que despliegue o para el workflow de main.
//
// Node >= 22.18 importa los esquemas .ts directamente (type stripping).
import { readFile, readdir, access, mkdir, writeFile } from 'node:fs/promises';
import { parse } from 'yaml';
import { z } from 'zod';
import { entriesSchema } from '../src/content/entries.schema.ts';
import {
  photoVariants,
  profileSchema,
  TODO_PATTERN,
  TODO_PLACEHOLDER,
} from '../src/content/profile.schema.ts';

// --quiet: genera content.ts y solo imprime errores (lo usan los hooks pre*). --verbose: detalle de avisos.
const quiet = process.argv.includes('--quiet');
const verbose = process.argv.includes('--verbose');

const root = new URL('../', import.meta.url);
const strictReason = process.env.AWS_BRANCH
  ? `build de Amplify, rama ${process.env.AWS_BRANCH}`
  : process.env.STRICT_CONTENT === '1'
    ? 'STRICT_CONTENT=1'
    : null;

const errors = [];
const warnings = [];

async function load(path, schema) {
  const raw = parse(await readFile(new URL(path, root), 'utf8')) ?? null;
  const result = schema.safeParse(raw);
  if (!result.success) {
    errors.push(`${path} no es válido:\n${indent(z.prettifyError(result.error))}`);
    return { raw, data: null };
  }
  return { raw, data: result.data };
}

const indent = (text) => text.replace(/^/gm, '    ');
const isTodo = (value) => typeof value === 'string' && TODO_PATTERN.test(value);
const isPlaceholder = (value) => typeof value === 'string' && TODO_PLACEHOLDER.test(value);
const normalize = (tag) => tag.trim().toLowerCase().replace(/\s+/g, ' ');

/** Rutas (a.b[0].c) de todos los strings con TODO. */
function findTodos(value, path = '') {
  if (isTodo(value)) return [path];
  if (Array.isArray(value)) return value.flatMap((v, i) => findTodos(v, `${path}[${i}]`));
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => findTodos(v, path ? `${path}.${k}` : k));
  }
  return [];
}

async function exists(publicPath) {
  try {
    await access(new URL(`public/${publicPath}`, root));
    return true;
  } catch {
    return false;
  }
}

const entries = await load('src/content/entries.yaml', entriesSchema);
const profile = await load('src/content/profile.yaml', profileSchema);

// 1. Archivos referenciados.
for (const entry of entries.data ?? []) {
  for (const file of [entry.preview.image, entry.preview.video].filter(Boolean)) {
    if (!(await exists(file))) errors.push(`entries.yaml › ${entry.id}: falta public/${file}`);
  }
}
for (const [lang, file] of Object.entries(profile.data?.cv ?? {})) {
  if (!isPlaceholder(file) && !(await exists(file)))
    errors.push(`profile.yaml › cv.${lang}: falta public/${file}`);
}
if (profile.data) {
  // Solo se publican las variantes optimizadas (sin EXIF). El original vive en media-src/
  // (gitignored) y no se exige aquí: en CI y en Amplify no existe.
  const { name } = profile.data.photo;
  for (const file of photoVariants(name)) {
    if (!(await exists(file)))
      errors.push(`profile.yaml › photo: falta public/${file} (corre npm run optimize:photo)`);
  }
  // Ningún original (jpg/png, posible EXIF) puede quedar en public/img/.
  const imgDir = new URL('public/img/', root);
  const published = await readdir(imgDir).catch(() => []);
  for (const file of published.filter((f) => /\.(jpe?g|png)$/i.test(f))) {
    errors.push(
      `public/img/${file}: no publiques originales (pueden traer EXIF); muévelo a media-src/`,
    );
  }
}

// 2. Vocabulario de tags: un solo texto por tag en entries, y skills escritos igual.
if (entries.data && profile.data) {
  const canonical = new Map(); // normalizado -> texto exacto
  for (const entry of entries.data) {
    for (const tag of entry.tags) {
      const key = normalize(tag);
      const seen = canonical.get(key);
      if (seen && seen !== tag) {
        errors.push(
          `entries.yaml › ${entry.id}: tag "${tag}" choca con "${seen}" (usa un solo texto)`,
        );
      } else {
        canonical.set(key, tag);
      }
    }
  }

  const unevidenced = [];
  for (const group of profile.data.skills) {
    for (const tag of group.tags) {
      if (isPlaceholder(tag)) continue;
      const match = canonical.get(normalize(tag));
      if (match === undefined) {
        unevidenced.push(`profile.yaml › skills.${group.id}: "${tag}"`);
      } else if (match !== tag) {
        errors.push(
          `profile.yaml › skills.${group.id}: "${tag}" debe escribirse "${match}", como en entries.yaml`,
        );
      }
    }
  }

  // Un solo aviso con el total; el detalle solo con --verbose.
  if (unevidenced.length > 0) {
    warnings.push(
      `${unevidenced.length} skills sin entradas que los evidencien` +
        (verbose ? `:\n${indent(unevidenced.join('\n'))}` : ' (usa --verbose para el detalle)'),
    );
  }
}

// 3. Placeholders TODO.
const todos = [
  ...findTodos(entries.raw).map((p) => `entries.yaml › ${p}`),
  ...findTodos(profile.raw).map((p) => `profile.yaml › ${p}`),
];
if (todos.length > 0) {
  const message = `${todos.length} placeholder(s) TODO pendientes:\n${indent(todos.join('\n'))}`;
  if (strictReason)
    errors.push(`${message}\n    (modo estricto por ${strictReason}: no se despliega con TODO)`);
  else warnings.push(message);
}

// 4. Contenido validado para la app: un módulo TS tipado (src/content/generated/, gitignored).
// Así el bundle no incluye zod ni el parser YAML, y el compilador comprueba los datos reales.
async function writeGenerated() {
  const dir = new URL('src/content/generated/', root);
  await mkdir(dir, { recursive: true });
  const site = {
    profile: profile.data,
    entries: entries.data,
    builtAt: new Date().toISOString(),
    photoVariants: photoVariants(profile.data.photo.name),
  };
  const source = [
    '// GENERADO por scripts/validate-content.mjs — no editar ni versionar.',
    "import type { SiteContent } from '../site-content';",
    '',
    `export const content: SiteContent = ${JSON.stringify(site, null, 2)};`,
    '',
  ].join('\n');
  await writeFile(new URL('content.ts', dir), source);
}

// Reporte.
if (!quiet) for (const w of warnings) console.warn(`⚠ ${w}`);
if (errors.length > 0) {
  for (const e of errors) console.error(`✖ ${e}`);
  process.exit(1);
}
await writeGenerated();
if (!quiet)
  console.log(
    `✔ Contenido válido: ${entries.data.length} entradas, perfil con ${profile.data.skills.length} grupos de skills` +
      (warnings.length ? ` (${warnings.length} aviso(s))` : ''),
  );
