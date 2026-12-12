#!/usr/bin/env node
// Genera la portada de una entrada sin demo (repo o documento) como public/previews/<id>.avif y .webp
// (1280×800, ≤ 300 KB, sin metadatos). La plantilla usa los tokens de src/styles.css (design-system):
// fondo oscuro, IBM Plex, un solo color de señal según la categoría y chips ATT&CK en mono.
//
// Datos (cada uno pisa al anterior):
//   1. la entrada con ese --id en src/content/entries.yaml (title, type, category, mitre);
//   2. el frontmatter del documento en --url (title, type, platform, status, mitre);
//   3. flags: --title, --type, --category, --platform, --mitre T1558.003,T1003.006
//
// Uso: npm run render:cover -- --id mi-writeup [--url https://github.com/u/writeups/blob/main/x.md]
//      [--lang es|en] [--out <dir>]
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';
import { MITRE_CATALOG } from '../src/app/core/mitre-catalog.ts';
import {
  assertId,
  assertUrl,
  dataUrl,
  fail,
  kb,
  launchBrowser,
  outDir,
  ROOT,
  VIEWPORT,
  writeImages,
} from './lib/media.mjs';

const { values } = parseArgs({
  options: {
    id: { type: 'string' },
    url: { type: 'string' },
    title: { type: 'string' },
    type: { type: 'string' },
    category: { type: 'string' },
    platform: { type: 'string' },
    mitre: { type: 'string' },
    lang: { type: 'string', default: 'es' },
    out: { type: 'string' },
  },
});

const id = assertId(values.id);
const lang = values.lang === 'en' ? 'en' : 'es';

const TYPE_LABEL = {
  es: { project: 'Proyecto', writeup: 'Write-up', lab: 'Lab', cert: 'Certificación' },
  en: { project: 'Project', writeup: 'Write-up', lab: 'Lab', cert: 'Certification' },
};
const PLATFORM_LABEL = {
  htb: 'Hack The Box',
  'htb-academy': 'HTB Academy',
  cwl: 'CyberWarFare Labs',
  goad: 'GOAD',
  'own-lab': lang === 'es' ? 'Lab propio' : 'Own lab',
  thm: 'TryHackMe',
  portswigger: 'PortSwigger Academy',
};
/** `type` del frontmatter de ../writeups → `type` de entries.yaml. */
const DOC_TYPE = { writeup: 'writeup', cheatsheet: 'writeup', 'cert-summary': 'cert' };

// 1. Entrada existente.
const entries = parse(await readFile(join(ROOT, 'src/content/entries.yaml'), 'utf8')) ?? [];
const entry = entries.find((e) => e.id === id);
const data = {
  title: entry?.title?.[lang],
  type: entry?.type,
  category: entry?.category,
  platform: undefined,
  mitre: entry?.mitre ?? [],
};

/** Límites del fetch remoto: herramienta local, pero la URL puede venir pegada de cualquier parte. */
const FETCH_LIMITS = { redirects: 3, timeoutMs: 10_000, maxBytes: 256 * 1024 };

/**
 * GET de texto con redirecciones manuales (cada salto se vuelve a validar con assertUrl, así un https
 * no puede rebotar a http interno), timeout total y tope de tamaño leyendo el cuerpo por partes.
 */
async function fetchText(start) {
  const signal = AbortSignal.timeout(FETCH_LIMITS.timeoutMs);
  let current = assertUrl(start);
  for (let hop = 0; ; hop++) {
    let res;
    try {
      res = await fetch(current, { redirect: 'manual', signal });
    } catch (err) {
      fail(
        `No pude leer ${current.href}: ${err.name === 'TimeoutError' ? 'timeout' : err.message}`,
      );
    }
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) fail(`Redirección sin Location desde ${current.href}`);
      if (hop >= FETCH_LIMITS.redirects)
        fail(`Demasiadas redirecciones (> ${FETCH_LIMITS.redirects})`);
      await res.body?.cancel();
      const next = assertUrl(new URL(location, current).href);
      // localhost solo se acepta en la URL inicial (para probar un dev server), nunca tras un salto.
      if (next.protocol !== 'https:') fail(`Redirección a un destino no https: ${next.href}`);
      current = next;
      continue;
    }
    if (!res.ok) fail(`No pude leer ${current.href} (HTTP ${res.status})`);
    const declared = Number(res.headers.get('content-length') ?? 0);
    if (declared > FETCH_LIMITS.maxBytes) fail(`Documento demasiado grande (${declared} bytes)`);
    const chunks = [];
    let total = 0;
    for await (const chunk of res.body) {
      total += chunk.length;
      if (total > FETCH_LIMITS.maxBytes)
        fail(`Documento demasiado grande (> ${FETCH_LIMITS.maxBytes} bytes)`);
      chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString('utf8');
  }
}

// 2. Frontmatter del documento.
if (values.url) {
  const url = assertUrl(values.url);
  // github.com/<owner>/<repo>/blob/<ref>/<path> → raw.githubusercontent.com/<owner>/<repo>/<ref>/<path>
  const raw =
    url.hostname === 'github.com' && url.pathname.split('/')[3] === 'blob'
      ? `https://raw.githubusercontent.com${url.pathname.replace('/blob/', '/')}`
      : url.href;
  const text = await fetchText(raw);
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) fail(`${raw} no tiene frontmatter`);
  let fm;
  try {
    // Pocos alias: un frontmatter legítimo no los necesita y así se acota un "alias bomb".
    fm = parse(match[1], { maxAliasCount: 10 }) ?? {};
  } catch (err) {
    fail(`Frontmatter inválido en ${raw}: ${err.message}`);
  }
  if (typeof fm !== 'object' || Array.isArray(fm)) fail(`Frontmatter inválido en ${raw}`);
  const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  // Mismo criterio que "Contenido sensible" de CLAUDE.md: nada de máquinas o labs activos.
  if (fm.status === 'active')
    fail('El documento tiene status: active; no se publica ni se le hace portada.');
  data.title = str(fm.title) ?? data.title;
  data.type = DOC_TYPE[str(fm.type)] ?? data.type ?? 'writeup';
  data.platform = str(fm.platform) ?? data.platform;
  data.mitre = Array.isArray(fm.mitre) ? fm.mitre.map(String) : data.mitre;
  data.category ??= 'security';
}

// 3. Flags.
data.title = values.title ?? data.title;
data.type = values.type ?? data.type;
data.category = values.category ?? data.category ?? 'security';
data.platform = values.platform ?? data.platform;
if (values.mitre)
  data.mitre = values.mitre
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

if (!data.title) fail('Falta el título: usa --title, --url o una entrada existente con ese --id');
if (!TYPE_LABEL[lang][data.type]) fail('--type debe ser project | writeup | lab | cert');
if (!['dev', 'security'].includes(data.category)) fail('--category debe ser dev | security');
for (const t of data.mitre) if (!/^T\d{4}(\.\d{3})?$/.test(t)) fail(`ID ATT&CK inválido: ${t}`);

// Tokens del design system, leídos de src/styles.css para no duplicarlos.
const css = await readFile(join(ROOT, 'src/styles.css'), 'utf8');
const token = (name) => {
  const m = new RegExp(`--color-${name}:\\s*([^;]+);`).exec(css);
  if (!m) fail(`No encuentro el token --color-${name} en src/styles.css`);
  return m[1].trim();
};
const c = Object.fromEntries(
  [
    'bg',
    'surface-1',
    'surface-2',
    'line',
    'line-strong',
    'fg',
    'fg-muted',
    'fg-subtle',
    'accent',
    'dev',
  ].map((n) => [n, token(n)]),
);
const signal = data.category === 'security' ? c.accent : c.dev;

const font = (pkg, file) =>
  dataUrl(join(ROOT, 'node_modules/@fontsource', pkg, 'files', file), 'font/woff2');
const fonts = {
  sans500: await font('ibm-plex-sans', 'ibm-plex-sans-latin-500-normal.woff2'),
  mono400: await font('ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2'),
  mono500: await font('ibm-plex-mono', 'ibm-plex-mono-latin-500-normal.woff2'),
};

// Todo el texto entra con textContent (nunca como HTML): la plantilla no interpola datos.
const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Plex Sans'; font-weight: 500; src: url(${fonts.sans500}) format('woff2'); }
@font-face { font-family: 'Plex Mono'; font-weight: 400; src: url(${fonts.mono400}) format('woff2'); }
@font-face { font-family: 'Plex Mono'; font-weight: 500; src: url(${fonts.mono500}) format('woff2'); }
* { box-sizing: border-box; margin: 0; }
html, body { width: ${VIEWPORT.width}px; height: ${VIEWPORT.height}px; }
body {
  background-color: ${c.bg};
  background-image:
    linear-gradient(${c.line} 1px, transparent 1px),
    linear-gradient(90deg, ${c.line} 1px, transparent 1px);
  background-size: 40px 40px;
  background-position: -1px -1px;
  color: ${c.fg}; font-family: 'Plex Sans', sans-serif;
  padding: 72px 80px; display: flex; flex-direction: column;
}
.panel {
  flex: 1; display: flex; flex-direction: column; justify-content: space-between;
  background: ${c['surface-1']}; border: 1px solid ${c['line-strong']}; border-radius: 12px;
  padding: 56px 64px;
}
.meta { font-family: 'Plex Mono', monospace; font-size: 20px; letter-spacing: 0.06em;
  text-transform: uppercase; color: ${c['fg-muted']}; display: flex; align-items: center; gap: 16px; }
.dot { width: 12px; height: 12px; border-radius: 999px; background: ${signal}; }
.sep { color: ${c['fg-subtle']}; }
h1 { font-weight: 500; font-size: 68px; line-height: 1.08; letter-spacing: -0.02em;
  text-wrap: balance; max-width: 960px; margin-top: 40px; }
.chips { display: flex; flex-wrap: wrap; gap: 12px; }
.chip { font-family: 'Plex Mono', monospace; font-size: 20px; padding: 10px 16px;
  border: 1px solid ${c['line-strong']}; border-radius: 8px; background: ${c['surface-2']}; color: ${c.fg}; }
.chip b { font-weight: 500; color: ${signal}; margin-right: 10px; }
.chip span { color: ${c['fg-muted']}; }
.foot { font-family: 'Plex Mono', monospace; font-size: 18px; letter-spacing: 0.06em;
  text-transform: uppercase; color: ${c['fg-subtle']}; display: flex; justify-content: space-between;
  margin-top: 28px; }
.foot .bar { width: 64px; height: 4px; background: ${signal}; align-self: center; }
</style></head>
<body><div class="panel">
  <div>
    <div class="meta"><span class="dot"></span><span id="type"></span><span class="sep" id="sep">·</span><span id="platform"></span></div>
    <h1 id="title"></h1>
  </div>
  <div class="chips" id="chips"></div>
</div>
<div class="foot"><span id="id"></span><span class="bar"></span></div>
</body></html>`;

const chips = data.mitre
  .slice(0, 6)
  .map((t) => ({ id: t, name: MITRE_CATALOG[t]?.split(': ').pop() ?? '' }));

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(
    ({ title, type, platform, id, chips }) => {
      const $ = (sel) => document.getElementById(sel);
      $('title').textContent = title;
      $('type').textContent = type;
      if (platform) $('platform').textContent = platform;
      else $('sep').remove();
      $('id').textContent = id;
      for (const chip of chips) {
        const el = document.createElement('span');
        el.className = 'chip';
        const code = document.createElement('b');
        code.textContent = chip.id;
        el.append(code);
        if (chip.name) {
          const name = document.createElement('span');
          name.textContent = chip.name;
          el.append(name);
        }
        $('chips').append(el);
      }
    },
    {
      title: data.title,
      type: TYPE_LABEL[lang][data.type],
      platform: data.platform ? (PLATFORM_LABEL[data.platform] ?? data.platform) : '',
      id,
      chips,
    },
  );
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: 'png' });
  const base = join(await outDir(values.out), id);
  for (const r of await writeImages(png, base))
    console.log(`✔ ${r.file} (${kb(r.bytes)}, q${r.quality})`);
} finally {
  await browser.close();
}
