---
name: add-entry
description: Agrega al portafolio una tarjeta de proyecto, write-up o lab a partir de una o varias URLs (repo de GitHub, demo desplegada o documento). Úsalo cuando Andrés pegue un link para mostrar en el portafolio.
argument-hint: <url> [url-relacionada]
---

# Agregar entrada al portafolio

Entrada: $ARGUMENTS

Si no hay URL, pídela y detente.

## 1. Clasificar los enlaces

| URL                                                            | Campo        |
| -------------------------------------------------------------- | ------------ |
| `github.com/<owner>/<repo>`                                    | `links.repo` |
| `github.com/<owner>/<repo>/tree/…` o `/blob/…` (carpeta o .md) | `links.docs` |
| cualquier otro `https://`                                      | `links.demo` |

Si hay repo pero no demo (o al revés), pregunta si existe la contraparte. Solo `https://`.

## 2. Reunir información (sin inventar)

- Repo: `gh repo view <owner>/<repo> --json name,description,repositoryTopics,homepageUrl,primaryLanguage,updatedAt` y el README con `gh api repos/<owner>/<repo>/readme -H "Accept: application/vnd.github.raw"`.
- Documento: `gh api repos/<owner>/<repo>/contents/<ruta> -H "Accept: application/vnd.github.raw"`; lee su frontmatter (`platform`, `status`, `mitre`).
- Demo: abre la URL con el MCP `playwright`; toma título, descripción y qué hace la app.

## 3. Verificar que se puede publicar

Aplica "Contenido sensible" de `CLAUDE.md`. Si es walkthrough de un lab de certificación, HTB activo o respuestas de HTB Academy: **detente y explícame por qué**.

## 4. Redactar la entrada

```yaml
- id: <kebab-case único>
  type: project | writeup | lab
  category: dev | security
  featured: false # pregúntame
  date: 'YYYY-MM' # fecha del último trabajo real, no de hoy
  title: { es: '…', en: '…' }
  summary: { es: '…', en: '…' } # ≤ 140 caracteres: qué es + qué demuestra
  preview: { image: 'previews/<id>.avif', video: 'previews/<id>.webm' } # relativo, SIN "/" inicial
  links: { demo: 'https://…', repo: 'https://…', docs: 'https://…' }
  tags: [máx 6, stack o herramientas reales]
  mitre: [solo técnicas demostradas]
  highlights: # SOLO si featured: true (ver abajo)
    es: ['…', '…', '…']
    en: ['…', '…', '…']
```

### Highlights (solo destacadas)

Si me respondes que la entrada va `featured: true`, **propón** `highlights`: de 1 a 3 bullets por idioma, ≤ 120 caracteres cada uno, y el mismo número en `es` y en `en`. Solo se ven en la tarjeta destacada.

- Cada bullet es un resultado o una decisión concreta sacada del README, del documento o de la demo: qué se construyó o se demostró, con qué y qué resultado tuvo. Un número real si existe.
- No repitas el `summary` ni la lista de tags. Nada de adjetivos vacíos ("robusto", "moderno").
- Si no hay evidencia suficiente para un bullet, no lo inventes: propón menos bullets o pregúntame.
- Si la entrada no es destacada, omite el campo.

## 5. Preview

Las rutas de `preview` son **relativas y sin `/` inicial** (`previews/<id>.avif`): el sitio vive bajo `/es/` y `/en/`, cada idioma lleva su propia copia de `public/` y el navegador las resuelve contra el `<base href>`. Una ruta con `/` inicial apunta a la raíz y da 404. Formatos válidos: `.avif`, `.webp` (o `.png` solo como fallback temporal) y video `.webm`. El nombre del archivo debe ser el `id`.

- Con demo: `node scripts/capture-preview.mjs --url <demo> --id <id>` (screenshot + video corto).
- Sin demo (repo o documento): `node scripts/render-cover.mjs --id <id>` genera una portada con título, plataforma y técnicas.
- Si los scripts aún no existen, toma un screenshot 1280×800 con el MCP `playwright`, guárdalo en `public/previews/<id>.png` y avísame.

## 6. Guardar y validar

1. Inserta la entrada en `src/content/entries.yaml` ordenada por `date` descendente.
2. `npm run validate:entries` en verde.
3. Muéstrame: la entrada final, los archivos de preview y los datos que supusiste. Espera mi confirmación antes de dar la tarea por cerrada. No hagas commit.
