#!/usr/bin/env node
// Sirve el build estático (dist/portfolio-web/browser) imitando a Amplify Hosting: aplica los headers
// de customHttp.yml y las reglas de amplify/custom-rules.json (301/302, rewrite 200 y 404). Sirve para
// probar la CSP, Trusted Types, las redirecciones y la 404 por idioma antes de desplegar.
// Solo para local/CI: implementa el subconjunto de reglas que usa este repo (fuentes exactas y `/<*>`
// al final), no todo el motor de Amplify.
//
// Uso: npm run build && npm run serve:amplify [-- --port 4300]
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const DIST = resolve(ROOT, 'dist/portfolio-web/browser');
const { values } = parseArgs({ options: { port: { type: 'string', default: '4300' } } });

const headers = (parse(await readFile(join(ROOT, 'customHttp.yml'), 'utf8')).customHeaders ?? [])
  .filter((h) => h.pattern === '**')
  .flatMap((h) => h.headers);
const rules = JSON.parse(await readFile(join(ROOT, 'amplify/custom-rules.json'), 'utf8'));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

/** Ruta pública → archivo dentro de DIST (o null). Sin salir de DIST. */
async function resolveFile(pathname) {
  const abs = normalize(join(DIST, decodeURIComponent(pathname)));
  if (abs !== DIST && !abs.startsWith(DIST + sep)) return null;
  for (const candidate of [abs, join(abs, 'index.html')]) {
    try {
      if ((await stat(candidate)).isFile()) return candidate;
    } catch {
      /* sigue */
    }
  }
  return null;
}

const matches = (source, pathname) =>
  source.endsWith('/<*>') ? pathname.startsWith(source.slice(0, -3)) : source === pathname;

async function send(res, status, file) {
  const body = await readFile(file);
  res.writeHead(status, {
    ...Object.fromEntries(headers.map((h) => [h.key, h.value])),
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
  });
  res.end(body);
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let { pathname } = url;
  try {
    // Amplify agrega la barra final a las carpetas (/es → /es/).
    if (!pathname.endsWith('/') && !extname(pathname) && (await resolveFile(pathname + '/'))) {
      res.writeHead(301, { Location: pathname + '/' + url.search });
      return res.end();
    }
    for (const rule of rules) {
      if (!matches(rule.source, pathname)) continue;
      if (rule.status === '301' || rule.status === '302') {
        res.writeHead(Number(rule.status), { Location: rule.target + url.search });
        return res.end();
      }
      if (rule.status === '200') {
        pathname = rule.target;
        break;
      }
      if (rule.status === '404' && !(await resolveFile(pathname))) {
        return await send(res, 404, await resolveFile(rule.target));
      }
    }
    const file = await resolveFile(pathname);
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('404');
    }
    await send(res, 200, file);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    console.error(err);
    res.end('500');
  }
}).listen(Number(values.port), '127.0.0.1', () => {
  console.log(`Amplify local: http://localhost:${values.port}/  (dist: ${DIST})`);
});
