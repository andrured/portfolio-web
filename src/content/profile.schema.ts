import { z } from 'zod';

/**
 * Fuente de verdad del tipo de `profile.yaml`. Lo valida `scripts/validate-content.mjs` en `prebuild`.
 *
 * Placeholders: en los campos con formato (email, URL, zona horaria, nivel, CV) se acepta en su lugar
 * un placeholder ESTRICTO: exactamente `TODO` o `TODO: <nota>`, sin `< > " ' \``. Así un placeholder no
 * puede colar un `javascript:…` ni HTML. Cualquier `TODO` en cualquier texto cuenta como pendiente: el
 * validador avisa en local/CI y falla en modo estricto (Amplify o STRICT_CONTENT=1).
 * La UI nunca debe enlazar ni mostrar un valor que cumpla `TODO_PLACEHOLDER`.
 *
 * Los helpers se duplican a propósito con `entries.schema.ts`: Node (type stripping) solo puede importar
 * otro `.ts` con la extensión explícita, y el tsconfig de Angular no lo permite.
 */

/** Detecta pendientes en cualquier texto (bio, pitch…). */
export const TODO_PATTERN = /\bTODO\b/;
/** Único formato que puede sustituir a un valor con formato. */
export const TODO_PLACEHOLDER = /^TODO(: [^<>"'`]*)?$/;

const todo = z
  .string()
  .regex(TODO_PLACEHOLDER, 'Placeholder inválido: usa "TODO" o "TODO: <nota>" sin < > " \' `');
const orTodo = <T extends z.ZodType>(schema: T) => z.union([schema, todo]);

const text = z.string().trim().min(1);

const bilingual = (max?: number) => {
  const field = max ? text.max(max, `Máximo ${max} caracteres`) : text;
  return z.strictObject({ es: field, en: field });
};

const kebab = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Debe ser kebab-case');

/** https, sin credenciales embebidas (`https://github.com@evil.com`) ni espacios. Igual que en entries.schema.ts. */
const safeHttpsUrl = z
  .url({ protocol: /^https$/, error: 'Solo se permiten URLs https://' })
  .refine(hasNoCredentialsOrSpaces, 'La URL no puede llevar usuario/contraseña ni espacios');

const httpsUrl = orTodo(safeHttpsUrl);

function hasNoCredentialsOrSpaces(value: string): boolean {
  if (/\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.username === '' && url.password === '';
  } catch {
    return false;
  }
}

const timeZones = new Set(Intl.supportedValuesOf('timeZone'));
const timeZone = orTodo(
  z
    .string()
    .refine((tz) => timeZones.has(tz), 'Zona horaria IANA inválida (p. ej. America/Bogota)'),
);

// Nombre de archivo sin puntos ni barras extra: letras, dígitos, "-" y "_" (p. ej. CV_Andres_Hernandez_ES.pdf).
const cvPath = orTodo(
  z.string().regex(/^cv\/[A-Za-z0-9_-]+\.pdf$/, 'Usa cv/<archivo>.pdf (relativo, sin "/" inicial)'),
);

/** Anchos (px) de las variantes de la foto: 1x y 2x del avatar de 176 px del hero. */
export const PHOTO_WIDTHS = [176, 352] as const;
export const PHOTO_FORMATS = ['avif', 'webp'] as const;

/**
 * El original vive en `media-src/<name>.jpg|jpeg|png` (en .gitignore: puede traer EXIF con GPS o
 * dispositivo) y NUNCA se publica. Solo se publican sus variantes, sin metadatos:
 * `andres` → `img/andres-176.avif`, `img/andres-176.webp`, … (las genera scripts/optimize-photo.mjs).
 */
export function photoVariants(name: string): string[] {
  return PHOTO_WIDTHS.flatMap((w) => PHOTO_FORMATS.map((ext) => `img/${name}-${w}.${ext}`));
}

const paragraphs = z.array(text).min(1, 'Al menos un párrafo').max(3, 'Máximo 3 párrafos');

export const skillGroupSchema = z.strictObject({
  id: kebab,
  label: bilingual(40),
  /** Mismo texto exacto que los `tags` de entries.yaml. */
  tags: z.array(text).min(1),
});

/** Hito de la línea de tiempo de «Sobre mí». Opcional: solo se muestra si el perfil la define. */
const timelineDate = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, 'Usa YYYY o YYYY-MM');

/** Primer mes del periodo (`YYYY` → `YYYY-01`) o último (`YYYY` → `YYYY-12`), para comparar. */
const startOf = (d: string) => (d.length === 4 ? `${d}-01` : d);
const endOf = (d: string) => (d.length === 4 ? `${d}-12` : d);

export const timelineItemSchema = z
  .strictObject({
    date: timelineDate,
    /** Fin del periodo (rangos). Debe ser igual o posterior a `date`. */
    end: timelineDate.optional(),
    kind: z.enum(['education', 'work', 'cert']),
    label: bilingual(80),
  })
  .refine((item) => item.end === undefined || endOf(item.end) >= startOf(item.date), {
    path: ['end'],
    message: '`end` no puede ser anterior a `date`',
  });

export const profileSchema = z.strictObject({
  name: text,
  role: bilingual(80),
  pitch: bilingual(160),
  /** Enfoque profesional, en una línea (panel de estado del hero). */
  focus: bilingual(120),
  bio: z
    .strictObject({ es: paragraphs, en: paragraphs })
    .refine((bio) => bio.es.length === bio.en.length, 'ES y EN deben tener los mismos párrafos'),
  location: z.strictObject({
    label: bilingual(60),
    timezone: timeZone,
  }),
  availability: z.strictObject({
    status: z.enum(['available', 'open', 'unavailable']),
    label: bilingual(80),
  }),
  email: orTodo(z.email('Email inválido')),
  links: z.object({ github: httpsUrl, linkedin: httpsUrl }).catchall(httpsUrl),
  photo: z.strictObject({
    /** Nombre base, sin carpeta ni extensión: el original es media-src/<name>.jpg (no publicado). */
    name: kebab,
    alt: bilingual(120),
  }),
  languages: z
    .array(
      z.strictObject({
        code: z.string().regex(/^[a-z]{2}$/, 'Código ISO 639-1 (es, en…)'),
        name: bilingual(30),
        level: orTodo(z.enum(['native', 'C2', 'C1', 'B2', 'B1', 'A2', 'A1'])),
        /** Matiz opcional junto al nivel, p. ej. "Conversacional". */
        detail: bilingual(30).optional(),
      }),
    )
    .min(1),
  cv: z.strictObject({ es: cvPath, en: cvPath }),
  /** Línea de tiempo opcional (hasta 8 hitos). No inventes fechas: añádela solo con datos reales. */
  timeline: z.array(timelineItemSchema).min(1).max(8).optional(),
  skills: z
    .array(skillGroupSchema)
    .min(1)
    .superRefine((groups, ctx) => {
      const ids = new Set<string>();
      groups.forEach((group, i) => {
        if (ids.has(group.id)) {
          ctx.addIssue({
            code: 'custom',
            path: [i, 'id'],
            message: `Grupo duplicado: ${group.id}`,
          });
        }
        ids.add(group.id);
        const tags = new Set<string>();
        group.tags.forEach((tag, j) => {
          if (tags.has(tag)) {
            ctx.addIssue({ code: 'custom', path: [i, 'tags', j], message: `Tag repetido: ${tag}` });
          }
          tags.add(tag);
        });
      });
    }),
});

export type Profile = z.infer<typeof profileSchema>;
export type TimelineItem = z.infer<typeof timelineItemSchema>;
export type SkillGroup = z.infer<typeof skillGroupSchema>;
