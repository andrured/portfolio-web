# Configuración de AWS Amplify Hosting

| Qué                                             | Dónde                       | Cómo se aplica                                                          |
| ----------------------------------------------- | --------------------------- | ----------------------------------------------------------------------- |
| Build (Node 24, `STRICT_CONTENT=1`, artefactos) | `/amplify.yml`              | Amplify lo lee del repo en cada build                                   |
| Headers de seguridad y de caché                 | `/customHttp.yml`           | Amplify lo lee del repo en cada build                                   |
| Redirecciones, rewrites y 404 por idioma        | `amplify/custom-rules.json` | Son "custom rules" de la app: se pegan una vez en la consola (abajo)    |

## Reglas (`custom-rules.json`)

Se evalúan de arriba hacia abajo ([orden de redirecciones](https://docs.aws.amazon.com/amplify/hosting/userguide/redirects.html#order-of-redirects)):

1. `/` → `/es/` con **301**: el español es el idioma por defecto.
2. `/.well-known/security.txt` → `/es/.well-known/security.txt` con **200** (rewrite): el archivo vive en la carpeta de cada idioma, pero RFC 9116 lo exige en la raíz.
3. `/robots.txt` → `/es/robots.txt` con **200**: los buscadores solo lo leen en la raíz.
4. `/sitemap.xml` → `/es/sitemap.xml` con **200**: lo referencia `robots.txt`.
5. `/en/<*>` → `/en/404/index.html` con **404**: página no encontrada en inglés.
6. `/es/<*>` → `/es/404/index.html` con **404**.
7. `/<*>` → `/es/404/index.html` con **404**: cualquier otra ruta.

Una regla **404** solo actúa cuando la ruta pedida no existe ("404 redirects occur when a request points to an address that doesn't exist", [misma página](https://docs.aws.amazon.com/amplify/hosting/userguide/redirects.html#types-of-redirects)). Por eso `/<*>` no tapa `/es/main-*.js` ni ningún otro archivo real. En cambio, una regla **200** (rewrite) o **301/302** sí aplica aunque el archivo exista: no agregues una con comodín antes de las 404 sin revisar el orden.

Los tipos `200`, `301`, `302`, `404` y `404-200` y el formato JSON están en:

- [Redirects and rewrites example reference](https://docs.aws.amazon.com/amplify/hosting/userguide/redirect-rewrite-examples.html) (incluye el ejemplo de 404 personalizada).
- [AWS::Amplify::App CustomRule](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-properties-amplify-app-customrule.html) (valores de `status`).

Los `index.csr.html` que genera `outputMode: "static"` se borran en el build (`amplify.yml`), así que no se sirven. Una petición a ellos cae en la regla 404.

## Crear la app en la consola (sin llaves de AWS en el equipo)

Todo se hace desde la consola web; no hace falta la AWS CLI ni access keys locales.

1. Entra a la consola de **Amplify Hosting** (la clásica): <https://console.aws.amazon.com/amplify/apps>. No es la de Gen 3 (`amplifygen3`): la app clásica tiene en el menú **Hosting → Rewrites and redirects** y **Custom headers**, y su build lee `amplify.yml`.
2. **Create new app** → **GitHub** → autoriza la Amplify GitHub App **solo para `andrured/portfolio-web`** → rama **`main`**.
3. En **Build settings**, Amplify detecta `amplify.yml` del repo: déjalo así (Node 24, `STRICT_CONTENT=1`, `baseDirectory: dist/portfolio-web/browser`). No agregues variables ni secretos: el build no necesita ninguno.
4. **Save and deploy** y espera a que el build quede en verde.
5. **Hosting → Rewrites and redirects → Manage redirects → Open text editor**, reemplaza todo el contenido por el JSON de abajo y guarda. Esto también elimina la regla SPA `/<*>` → `/index.html` que Amplify agrega por defecto, que aquí no sirve (cada ruta está prerenderizada).
6. **Hosting → Custom headers**: no edites nada. `customHttp.yml` del repo tiene prioridad sobre la consola ("Custom headers set in the customHttp.yml file … override custom headers defined in the Custom headers section in the Amplify console", [Setting custom headers](https://docs.aws.amazon.com/amplify/hosting/userguide/setting-custom-headers.html)). Si la consola muestra headers distintos, se aplican los del archivo en el siguiente build.
7. Si cambiaste reglas o headers después del primer build: **Redeploy this version** en la rama `main`.

Pasos y nombres de pantalla: [Host a static website](https://docs.aws.amazon.com/hands-on/latest/host-static-website/host-static-website.html) (paso 3) y [Setting custom headers](https://docs.aws.amazon.com/amplify/hosting/userguide/setting-custom-headers.html).

### JSON de rewrites y redirects

Es el contenido de `amplify/custom-rules.json`, listo para pegar:

```json
[
  {
    "source": "/",
    "target": "/es/",
    "status": "301",
    "condition": null
  },
  {
    "source": "/.well-known/security.txt",
    "target": "/es/.well-known/security.txt",
    "status": "200",
    "condition": null
  },
  {
    "source": "/robots.txt",
    "target": "/es/robots.txt",
    "status": "200",
    "condition": null
  },
  {
    "source": "/sitemap.xml",
    "target": "/es/sitemap.xml",
    "status": "200",
    "condition": null
  },
  {
    "source": "/en/<*>",
    "target": "/en/404/index.html",
    "status": "404",
    "condition": null
  },
  {
    "source": "/es/<*>",
    "target": "/es/404/index.html",
    "status": "404",
    "condition": null
  },
  {
    "source": "/<*>",
    "target": "/es/404/index.html",
    "status": "404",
    "condition": null
  }
]
```

## Verificar el despliegue

Con la URL de la app (`https://main.<app-id>.amplifyapp.com`):

```bash
B=https://main.<app-id>.amplifyapp.com
curl -sI $B/                      # 301, location: /es/
curl -sI $B/es/                   # 200 + CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy; Cache-Control: no-cache
curl -sI $B/es/no-existe          # 404 con la página de /es/404/ (text/html)
curl -sI $B/en/no-existe          # 404 con la página de /en/404/
curl -sI $B/.well-known/security.txt   # 200 text/plain
curl -sI $B/robots.txt              # 200 text/plain
curl -sI $B/sitemap.xml             # 200 XML con /es/ y /en/
curl -sI $B/es/index.csr.html     # 404 (se borra en el build)
curl -sI $B/es/$(curl -s $B/es/ | grep -o 'main-[A-Z0-9]*\.js' | head -1)   # Cache-Control: public, max-age=31536000, immutable
```

- Si `/es/` responde **sin** `Content-Security-Policy`, Amplify no tomó `customHttp.yml`: confirma que el archivo está en la raíz del repo en la rama desplegada, revisa en **Hosting → Custom headers** qué muestra la consola y vuelve a desplegar.
- Si un `Cache-Control` no coincide con lo esperado (por ejemplo en `/es/`), es la coincidencia de patrones de Amplify: ajusta el patrón en `customHttp.yml` (los de caché no se solapan entre sí).
- En local, `npm run build && npm run serve:amplify` imita estos headers y reglas.

## Dominio del sitio en robots.txt y sitemap.xml

`public/robots.txt` y `public/sitemap.xml` llevan la URL absoluta del sitio (`https://main.d1hzddmy01hcne.amplifyapp.com`), porque los buscadores la exigen. Si conectas un dominio propio, cámbiala en los dos archivos y en los CV. `npm run check:dist` falla si robots.txt y el sitemap no usan el mismo origen https.

## Por qué Amplify Hosting y no el nuevo AWS Amplify (Gen 3)

En Gen 3, un sitio estático no puede definir headers propios ni una 404 personalizada ([Steps to migrate your app](https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.html)). Por eso este sitio se queda en Amplify Hosting.
