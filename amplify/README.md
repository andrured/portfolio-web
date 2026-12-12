# Configuración de AWS Amplify Hosting

| Qué                                             | Dónde                       | Cómo se aplica                                                          |
| ----------------------------------------------- | --------------------------- | ----------------------------------------------------------------------- |
| Build (Node 24, `STRICT_CONTENT=1`, artefactos) | `/amplify.yml`              | Amplify lo lee del repo en cada build                                   |
| Headers de seguridad (CSP, HSTS, …)             | `/customHttp.yml`           | Amplify lo lee del repo en cada build                                   |
| Redirecciones, rewrites y 404 por idioma        | `amplify/custom-rules.json` | Son "custom rules" de la app: se aplican una vez con la AWS CLI (abajo) |

## Reglas (`custom-rules.json`)

Se evalúan de arriba hacia abajo ([orden de redirecciones](https://docs.aws.amazon.com/amplify/hosting/userguide/redirects.html#order-of-redirects)):

1. `/` → `/es/` con **301**: el español es el idioma por defecto.
2. `/.well-known/security.txt` → `/es/.well-known/security.txt` con **200** (rewrite): el archivo vive en la carpeta de cada idioma, pero RFC 9116 lo exige en la raíz.
3. `/en/<*>` → `/en/404/index.html` con **404**: página no encontrada en inglés.
4. `/es/<*>` → `/es/404/index.html` con **404**.
5. `/<*>` → `/es/404/index.html` con **404**: cualquier otra ruta.

Una regla **404** solo actúa cuando la ruta pedida no existe ("404 redirects occur when a request points to an address that doesn't exist", [misma página](https://docs.aws.amazon.com/amplify/hosting/userguide/redirects.html#types-of-redirects)). Por eso `/<*>` no tapa `/es/main-*.js` ni ningún otro archivo real. En cambio, una regla **200** (rewrite) o **301/302** sí aplica aunque el archivo exista: no agregues una con comodín antes de las 404 sin revisar el orden.

Los tipos `200`, `301`, `302`, `404` y `404-200` y el formato JSON están en:

- [Redirects and rewrites example reference](https://docs.aws.amazon.com/amplify/hosting/userguide/redirect-rewrite-examples.html) (incluye el ejemplo de 404 personalizada).
- [AWS::Amplify::App CustomRule](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-properties-amplify-app-customrule.html) (valores de `status`).

Los `index.csr.html` que genera `outputMode: "static"` se borran en el build (`amplify.yml`), así que no se sirven. Una petición a ellos cae en la regla 404.

## Aplicar las reglas

Con la app ya creada en Amplify Hosting y la AWS CLI autenticada ([`update-app`](https://docs.aws.amazon.com/cli/latest/reference/amplify/update-app.html)):

```bash
aws amplify update-app --app-id <APP_ID> --custom-rules file://amplify/custom-rules.json
```

También se pueden pegar en la consola: **Hosting → Rewrites and redirects → Manage → Open text editor**.

## Por qué Amplify Hosting y no el nuevo AWS Amplify (Gen 3)

En Gen 3, un sitio estático no puede definir headers propios ni una 404 personalizada ([Steps to migrate your app](https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.html)). Por eso este sitio se queda en Amplify Hosting.
