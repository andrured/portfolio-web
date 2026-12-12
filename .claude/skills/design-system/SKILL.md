---
name: design-system
description: Dirección visual, tokens, tipografía, layout, componentes y reglas de movimiento del portafolio. Úsalo antes de crear o cambiar cualquier componente, sección o estilo.
---

# Design system — "consola de operaciones"

**Dirección:** un panel de operaciones de un equipo de seguridad, en versión editorial: oscuro, preciso, denso en información y con un solo color de señal (ámbar). Cada pixel muestra evidencia: números reales, técnicas, enlaces. **Denso no significa apretado**: hay jerarquía clara y aire medido, nunca secciones vacías de 120 px.

## Tokens (Tailwind v4, `src/styles.css`)

```css
@theme {
  --color-bg: #0B0D10;
  --color-surface-1: #111419;
  --color-surface-2: #171B22;
  --color-surface-3: #1E232C;
  --color-line: #262C36;
  --color-line-strong: #3A4250;
  --color-fg: #E7EAF0;
  --color-fg-muted: #9AA3B2;
  --color-fg-subtle: #7A8394;
  --color-accent: #F5A524;
  --color-accent-fg: #1A1204;
  --color-dev: #5AA9FF;
  --color-ok: #3DD68C;
  --color-danger: #FF6B6B;
  --font-sans: "IBM Plex Sans", system-ui, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);

  /* Escala tipográfica: clases text-hero, text-h2, text-h3, text-body, text-secondary, text-meta */
  --text-hero: 40px;      --text-hero--line-height: 44px;
  --text-h2: 28px;        --text-h2--line-height: 34px;
  --text-h3: 18px;        --text-h3--line-height: 24px;
  --text-body: 15px;      --text-body--line-height: 24px;
  --text-secondary: 14px; --text-secondary--line-height: 20px;
  --text-meta: 12px;      --text-meta--line-height: 16px;

  --container-page: 1200px; /* max-w-page */
}

/* Utilidad `meta`: mono + text-meta + uppercase + tracking 0.06em + fg-subtle */
@utility meta { /* ver src/styles.css */ }
```

Contraste verificado (WCAG): `fg` ≥ 13:1, `fg-muted` ≥ 6.2:1 y `accent` ≥ 7.7:1 en todas las superficies. `fg-subtle` pasa 4.5:1 en `bg`, `surface-1` y `surface-2`, pero **no** en `surface-3`: ahí no lo uses para texto. `accent-fg` sobre `accent`: 9:1.

**Uso del color:**
- `accent` (ámbar) = acción principal, foco, categoría *security*. Solo uno por vista.
- `dev` (azul) = categoría *desarrollo*.
- `ok` = "disponible" y estados positivos.
- Nada más lleva color. Sin degradados, glow ni neón.

## Tipografía

| Rol | Clase | Uso |
|---|---|---|
| Hero | 40/44 px, 500, tracking -0.02em | Solo el titular del hero |
| H2 de sección | 28/34, 500 | Una por sección |
| H3 de tarjeta | 18/24, 500 | Títulos de tarjeta |
| Cuerpo | 15/24, 400 | Párrafos |
| Secundario | 14/20, 400, `fg-muted` | Resúmenes |
| Metadata | Mono 12/16, uppercase, tracking 0.06em, `fg-subtle` | Fechas, tipo, IDs ATT&CK, contadores |

Mono solo para metadata, datos y código; nunca para párrafos.

## Layout
- Contenedor de 1200 px como máximo, grid de 12 columnas, gutter de 24 px (16 px en móvil).
- Espacio entre secciones: 72 px en desktop, 48 px en móvil. Encabezado de sección = metadata mono (`02 / SKILLS`) + H2 + una línea de contexto.
- Grid de tarjetas: 3 columnas en desktop, 2 en tablet, 1 en móvil. Las `featured` ocupan 2 columnas (bento).
- Breakpoints a probar: 360, 768, 1024 y 1440.

## Componentes (`src/app/ui/`)
- **EntryCard**:
  - Media 16:10: imagen; en hover/focus hace crossfade de 150 ms al video `.webm` en mute y loop.
  - Fila mono con tipo · fecha y un punto de color de la categoría.
  - Título (enlaza a la acción principal), resumen y hasta 4 tags (+N).
  - Chips ATT&CK en mono.
  - Fila de acciones: Demo ↗ · Código · Docs · Verificar (solo las que existan).
  - Interacción: spotlight radial que sigue al puntero (variables CSS, sin JS pesado). El borde pasa a `line-strong` y la media escala a 1.02.
  - Con `prefers-reduced-motion`: imagen estática, sin spotlight y sin video.
- **Stat**: número grande (28 px, tabular-nums) + etiqueta en mono. El valor siempre se calcula desde `entries.yaml`.
- **Badge** (tipo), **Tag** (stack), **MitreChip** (`T1558.003` con tooltip del nombre de la técnica).
- **Button**: `primary` (fondo `accent`, texto `accent-fg`), `secondary` (borde `line-strong`) y `ghost`. Altura de 36 px, radio `md`.
- **SectionHeader**, **LangToggle** (ES | EN, conserva la ruta y el ancla) y **ExternalLink** (ícono ↗, `rel="noopener noreferrer"`, aria-label "abre en otra pestaña").

## Secciones del home
1. **Hero**:
   - A la izquierda, foto (176 px, radio `lg`, borde `line`) con nombre, rol ("AppSec / DevSecOps · Red Team"), pitch de una línea, estado "Disponible · Colombia y remoto LATAM" y CTAs (CV ES/EN, GitHub, LinkedIn, copiar email).
   - A la derecha, un **panel de estado** en mono con ubicación y zona horaria, enfoque, certificaciones, idiomas y último lab completado. Los datos salen de `profile.yaml` y `entries.yaml`.
2. **Stats**: certificaciones · labs documentados · proyectos · técnicas ATT&CK únicas.
3. **Sobre mí**: tres párrafos cortos + una línea de tiempo compacta (formación, trabajo freelance, certificaciones).
4. **Skills**:
   - Grupos (Ofensiva, AppSec/DevSecOps, Desarrollo, Cloud e infra). Cada skill muestra **cuántas entradas la evidencian** y enlaza al filtro correspondiente.
   - Debajo va una franja de cobertura ATT&CK por táctica (heatmap compacto).
5. **Certificaciones**: tarjetas con badge, emisor, fecha, Verificar ↗ y Qué demostré ↗.
6. **Proyectos y documentación**: filtros (Todo · Desarrollo · Ciberseguridad · Write-ups · Labs) + grid bento.
7. **Contacto + footer**: email, GitHub, LinkedIn, enlace a `security.txt`, fecha del último build.

## Movimiento (principios de Emil Kowalski)
- Duraciones de 150 a 250 ms con `--ease-out`. Nada de bounce ni de animar `width`, `height`, `top` o `left`: solo `transform` y `opacity`.
- Entradas al hacer scroll: una sola vez, stagger ≤ 40 ms y desplazamiento ≤ 8 px.
- Todo dentro de `@media (prefers-reduced-motion: no-preference)`.

## Prohibido
Matrix rain, texto glitch, efecto typewriter, glow o neón, barras de "porcentaje de skill", fotos de stock "hacker con capucha", carruseles automáticos, emojis como íconos, más de un color de acento por vista, secciones casi vacías.

## Revisión
Antes de cerrar una sección, pasa los skills globales **taste** (anti-patrones) e **Impeccable** (audit → polish). Propón los cambios y aplica solo los que Andrés apruebe.
