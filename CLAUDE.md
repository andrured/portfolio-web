# portfolio-web — Portafolio de Andrés Hernández

Portafolio personal bilingüe (ES/EN) orientado a **AppSec / DevSecOps / Red Team**. Es una **vitrina que enlaza hacia afuera**: muestra foto, perfil, skills, certificaciones y tarjetas de proyectos y documentación que **abren en otra pestaña** (demo desplegada aparte o repo de GitHub). No aloja proyectos ni renderiza write-ups.

## Workspace (3 repos hermanos)

```
../portfolio-web    ← ESTE repo (público, se despliega en AWS Amplify Hosting)
../writeups         ← repo público de documentación (GitHub lo renderiza)
../notes-private    ← repo PRIVADO: notas completas de labs (con flags). SOLO LECTURA.
```

- `../writeups` y `../notes-private` están en `permissions.additionalDirectories`.
- **Nunca** escribas en `../notes-private` (un hook lo bloquea). Solo se lee `../notes-private/inbox/`.
- **Nunca** copies contenido de `notes-private` a un repo público sin pasar por el agente `writeup-editor` y el skill `writeup-format`.

## Stack (decisiones cerradas — no cambiarlas sin preguntarme)

| Capa      | Decisión                                                                                                                                                                               |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework | Angular última estable: standalone, signals, zoneless, control flow `@if/@for`, `inject()`                                                                                             |
| Render    | SSG: `@angular/ssr` con `outputMode: "static"`; todas las rutas prerenderizadas. Sin SSR en runtime                                                                                    |
| i18n      | `@angular/localize`, locales `es` (default) y `en` → `/es/` y `/en/`. Toggle en la navbar que conserva la ruta                                                                         |
| Estilos   | Tailwind CSS v4 + tokens del skill `design-system`. Sin librerías de componentes                                                                                                       |
| Fuentes   | IBM Plex Sans + IBM Plex Mono vía `@fontsource` (self-hosted, nada de Google Fonts)                                                                                                    |
| Datos     | `src/content/entries.yaml` y `profile.yaml` validados con Zod (`entries.schema.ts`, `profile.schema.ts`) por `scripts/validate-content.mjs` en `prebuild` (`npm run validate:entries`) |
| Imágenes  | `NgOptimizedImage`; previews AVIF/WebP + video `.webm` corto generados por `scripts/capture-preview.mjs`                                                                               |
| Hosting   | AWS Amplify Hosting (estático, CDN, headers custom). Sin backend en este repo                                                                                                          |
| CI        | GitHub Actions en cada PR: gitleaks, npm audit, Semgrep, `validate:entries`, build                                                                                                     |

## Estructura objetivo

```
src/app/
  core/            # servicios (EntriesService con signals), i18n helpers
  ui/              # primitivos: button, badge, tag, stat, section-header, lang-toggle, entry-card
  sections/        # hero, stats, about, skills, certifications, projects (home = composición)
  pages/           # home, not-found
src/content/       # entries.yaml + entries.schema.ts, profile.yaml + profile.schema.ts
src/locale/        # messages.xlf (extraído) y messages.en.xlf (traducción)
public/previews/   # <id>.avif, <id>.webp, <id>.webm
public/certs/      # <id>.png | .svg (badge o certificado)
public/cv/         # CV en PDF, ES y EN
scripts/           # validate-content.mjs, capture-preview.mjs
```

## Modelo de datos (`entries.yaml`)

Fuente de verdad del tipo: `entries.schema.ts`. Resumen:

- `id` (kebab-case, único) · `type`: `project | writeup | lab | cert` · `category`: `dev | security`
- `featured` (bool) · `date` (YYYY-MM) · `title` y `summary` como `{ es, en }` (summary ≤ 140 caracteres)
- `preview`: `{ image, video? }` · `links`: `{ demo?, repo?, docs?, verify? }` (al menos uno, todos `https://`)
- `tags` (stack o herramientas) · `mitre` (IDs `T1234` o `T1234.001`, opcional)
- Las métricas del home (labs, proyectos, certificaciones, técnicas ATT&CK únicas) **se calculan** desde aquí; nunca se escriben a mano.

**Rutas de archivos (previews, certs, CV): relativas y SIN `/` inicial.** El sitio vive bajo `/es/` y `/en/`, cada idioma lleva su copia de `public/` y la ruta se resuelve contra el `<base href>`; una ruta con `/` inicial da 404.

- Proyectos, write-ups y labs: `previews/<id>.avif | .webp` (`.png` solo como fallback temporal) y video `previews/<id>.webm`.
- Certificaciones (`type: cert`): `certs/<id>.png | .svg | .webp | .avif`.
- El nombre del archivo es el `id`, y el validador comprueba que exista en `public/`.

## Perfil (`profile.yaml`)

Fuente de verdad: `profile.schema.ts`. Contiene el nombre, y en `{ es, en }` el rol, el pitch, la bio (1 a 3 párrafos) y la disponibilidad. También la ubicación (con zona horaria IANA), el email, los links (`github` y `linkedin` obligatorios, todos `https://`), los idiomas (nivel MCER), el CV (`cv/<archivo>.pdf` en ES y EN) y los skills por grupo.

- Los **tags de skills** usan exactamente el mismo texto que los `tags` de `entries.yaml`. Si un tag solo difiere en mayúsculas o espacios, el validador falla. Si un skill todavía no tiene ninguna entrada que lo evidencie, el validador solo avisa.
- **Placeholders `TODO`**: cualquier texto con `TODO` cuenta como pendiente. En los campos con formato (email, URL, zona horaria, nivel, CV), el placeholder tiene que ser exactamente `TODO` o `TODO: <nota>`, sin `< > " ' \``. Si queda alguno, el validador avisa en local y en CI, pero **falla en modo estricto**: en Amplify (cuando existe `AWS_BRANCH`) o con `STRICT_CONTENT=1`. Así no se despliega un perfil a medias. La UI nunca enlaza ni muestra un valor placeholder.
- **URLs**: solo `https://`, sin usuario ni contraseña embebidos (`https://github.com@evil.com`) y sin espacios. Se aplica en `entries.yaml` y en `profile.yaml`.

## Reglas de código

- Componentes standalone, `ChangeDetectionStrategy.OnPush`, inputs/outputs con `input()`/`output()`, estado con signals. Sin NgModules, sin `any`, sin `@angular/animations` (CSS + `animate.enter/leave` nativo).
- Rutas lazy. Nada de lógica en templates más allá de bindings simples.
- **Todo texto de UI** va marcado para i18n (`i18n` / `$localize`). Los datos bilingües salen de `entries.yaml` / `profile.yaml` según `LOCALE_ID`.
- Accesibilidad: HTML semántico, foco visible, contraste AA, navegación por teclado, `alt` en imágenes, `prefers-reduced-motion` respetado en toda animación.
- Antes de generar código Angular nuevo, consulta el MCP `angular-cli` (best practices) — no uses APIs de memoria si hay duda.

## Seguridad (este sitio es mi carta de presentación AppSec)

- **Prohibido**: `innerHTML`/`[innerHTML]`, `bypassSecurityTrust*`, `eval`, `new Function`, scripts de terceros, trackers, iframes externos, handlers inline (`onclick=`, `onload=`).
- Enlaces externos: `target="_blank" rel="noopener noreferrer"` y solo `https:` (lo valida el schema).
- CSP estricta con `security.autoCsp` de Angular + Trusted Types (`angular`, `angular#bundler`). `script-src` jamás lleva `'unsafe-inline'`; `style-src` puede necesitarlo porque Angular inyecta los estilos de componentes. Si `inlineCritical` rompe la CSP, desactívalo.
- Headers en Amplify: CSP, HSTS (preload), `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` mínima, `frame-ancestors 'none'`. Publicar `/.well-known/security.txt`.
- Nunca secretos en el repo. Antes de configurar algo de AWS, **verifica con el MCP `aws-docs`** y cita la página; no asumas límites del plan gratuito.

## Contenido sensible (lo hace cumplir el hook `guard-writes` y el content gate)

- HTB: solo máquinas/challenges **retirados**. HTB Academy: nunca respuestas ni contenido de módulos; solo cheat-sheets propios por técnica.
- Labs/exámenes de certificación (CRTA, Certified AD Red Team Specialist, TELECORE.AD): nunca walkthrough, flags, credenciales ni hostnames. Solo la página "qué demostré" (técnicas + ATT&CK). Las técnicas se documentan completas sobre **GOAD** o labs propios.
- Nunca flags, hashes completos (NT/NTLM, Kerberos), llaves privadas ni IPs públicas reales en repos públicos.

## Diseño

- Denso y pulido, nunca minimalista vacío. Sigue el skill `design-system`.
- Para pulir usa mis skills globales: **Impeccable** (audit/critique/polish/harden), **taste** (anti-patrones) y el de animaciones de **Emil Kowalski**. Proponer cambios; aplicar solo los que yo apruebe.

## Orquestación (la sesión principal delega; los subagentes no se llaman entre sí)

| Agente              | Cuándo                                                                                        |
| ------------------- | --------------------------------------------------------------------------------------------- |
| `angular-ui`        | Componentes, secciones, layout, i18n de UI                                                    |
| `entries`           | Altas/cambios en `entries.yaml`, previews, certificaciones (skills `add-entry`, `cert-entry`) |
| `writeup-editor`    | Convertir `../notes-private/inbox/*.md` en write-ups públicos en `../writeups`                |
| `security-reviewer` | Al cerrar cada fase y antes de cada merge a `main` (solo lectura)                             |
| `qa-visual`         | Después de cambios visibles: screenshots, consola, a11y, Lighthouse                           |

## Comandos

- `npm start` — dev server · `npm run build` — build estático (ES + EN)
- `npm run check` — lint + typecheck + tests + `validate:entries` (debe pasar antes de cualquier commit)

## Definición de terminado

1. `npm run check` y `npm run build` en verde.
2. Sin errores en consola; responsive 360 / 768 / 1440; ES y EN completos.
3. `security-reviewer` sin hallazgos high/medium abiertos.

## Git

Rama por tarea (`feat/…`, `fix/…`), Conventional Commits, PR a `main` (Amplify despliega `main`). **No hagas push ni merge sin preguntarme.**
