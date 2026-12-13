#!/usr/bin/env node
// Comprueba el build estático antes de desplegar (lo corre el CI después de `npm run build`):
// - nada de /dev ni fixtures en producción;
// - ningún script inline ejecutable ni handler on*= (la CSP es script-src 'self', sin hashes);
// - existen la home y la 404 de cada idioma, y .well-known/security.txt con Expires en el futuro;
// - robots.txt apunta al sitemap.xml, y el sitemap lista /es/ y /en/ con sus hreflang, todo en el mismo
//   origen https.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/portfolio-web/browser/', import.meta.url));
const LOCALES = ['es', 'en'];
const errors = [];

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

const exists = (path) =>
  stat(path).then(
    () => true,
    () => false,
  );

for (const locale of LOCALES) {
  for (const page of ['index.html', '404/index.html', '.well-known/security.txt', 'robots.txt', 'sitemap.xml']) {
    if (!(await exists(join(DIST, locale, page)))) errors.push(`falta ${locale}/${page}`);
  }
  if (await exists(join(DIST, locale, 'dev')))
    errors.push(`${locale}/dev/ no debe existir en producción`);
}

for await (const file of walk(DIST)) {
  const rel = relative(DIST, file).replaceAll('\\', '/');
  if (!/\.(html|js|css|txt|json)$/.test(file)) continue;
  const text = await readFile(file, 'utf8');
  if (/fixture-showcase|ui-showcase|home-fixture/.test(text))
    errors.push(`${rel}: contiene código o datos de /dev`);
  if (!file.endsWith('.html')) continue;
  for (const [tag] of text.matchAll(/<script\b[^>]*>/g)) {
    const executable = !/\bsrc=/.test(tag) && !/type=["']application\/(ld\+)?json["']/.test(tag);
    if (executable)
      errors.push(`${rel}: script inline ejecutable (rompe script-src 'self'): ${tag}`);
  }
  if (/\son[a-z]+\s*=\s*["']/i.test(text.replace(/<script[\s\S]*?<\/script>/g, '')))
    errors.push(`${rel}: atributo on*= (handler inline)`);
}

for (const locale of LOCALES) {
  const path = join(DIST, locale, '.well-known/security.txt');
  if (!(await exists(path))) continue;
  const expires = /^Expires:\s*(.+)$/m.exec(await readFile(path, 'utf8'))?.[1];
  if (!expires || !(new Date(expires) > new Date()))
    errors.push(`${locale}/.well-known/security.txt: Expires vencido o ausente`);
}

if (errors.length) {
  for (const e of errors) console.error(`✖ ${e}`);
  process.exit(1);
}
// robots.txt y sitemap.xml: se sirven en la raíz con un rewrite a /es/ (amplify/custom-rules.json).
{
  const robots = await readFile(join(DIST, 'es', 'robots.txt'), 'utf8').catch(() => '');
  const sitemap = await readFile(join(DIST, 'es', 'sitemap.xml'), 'utf8').catch(() => '');
  const sitemapUrl = robots.match(/^Sitemap:\s*(\S+)\s*$/m)?.[1];
  let origin = '';
  try {
    const url = new URL(sitemapUrl ?? '');
    if (url.protocol !== 'https:' || url.pathname !== '/sitemap.xml') throw new Error();
    origin = url.origin;
  } catch {
    errors.push('robots.txt: falta "Sitemap: https://<origen>/sitemap.xml"');
  }
  if (origin) {
    const urls = [...sitemap.matchAll(/(?:<loc>|href=")([^<"]+)/g)].map((m) => m[1]);
    if (urls.some((u) => !u.startsWith(origin + '/')))
      errors.push(`sitemap.xml: todas las URLs deben estar en ${origin}`);
    for (const locale of LOCALES) {
      if (!sitemap.includes(`<loc>${origin}/${locale}/</loc>`)) errors.push(`sitemap.xml: falta <loc> de /${locale}/`);
      if (!sitemap.includes(`hreflang="${locale}" href="${origin}/${locale}/"`))
        errors.push(`sitemap.xml: falta hreflang ${locale}`);
    }
    if (!/hreflang="x-default"/.test(sitemap)) errors.push('sitemap.xml: falta hreflang x-default');
  }
}

console.log('✔ dist listo: sin /dev, sin scripts inline, 404, security.txt, robots.txt y sitemap por idioma');
