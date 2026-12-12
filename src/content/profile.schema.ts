import { z } from 'zod';

/**
 * Fuente de verdad del tipo de `profile.yaml`. Lo valida `scripts/validate-content.mjs` en `prebuild`.
 *
 * Placeholders: cualquier texto con `TODO` se acepta como pendiente, incluso en campos con formato
 * (email, URL, zona horaria, CV). El validador avisa en local/CI y falla en Amplify (`AWS_BRANCH`).
 *
 * Los helpers se duplican a propósito con `entries.schema.ts`: Node (type stripping) solo puede importar
 * otro `.ts` con la extensión explícita, y el tsconfig de Angular no lo permite.
 */

export const TODO_PATTERN = /\bTODO\b/;

const todo = z.string().regex(TODO_PATTERN);
const orTodo = <T extends z.ZodType>(schema: T) => z.union([schema, todo]);

const text = z.string().trim().min(1);

const bilingual = (max?: number) => {
  const field = max ? text.max(max, `Máximo ${max} caracteres`) : text;
  return z.strictObject({ es: field, en: field });
};

const kebab = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Debe ser kebab-case');

const httpsUrl = orTodo(z.url({ protocol: /^https$/, error: 'Solo se permiten URLs https://' }));

const timeZones = new Set(Intl.supportedValuesOf('timeZone'));
const timeZone = orTodo(
  z
    .string()
    .refine((tz) => timeZones.has(tz), 'Zona horaria IANA inválida (p. ej. America/Bogota)'),
);

const cvPath = orTodo(
  z.string().regex(/^cv\/[a-z0-9-]+\.pdf$/, 'Usa cv/<archivo>.pdf (relativo, sin "/" inicial)'),
);

const paragraphs = z.array(text).min(1, 'Al menos un párrafo').max(3, 'Máximo 3 párrafos');

export const skillGroupSchema = z.strictObject({
  id: kebab,
  label: bilingual(40),
  /** Mismo texto exacto que los `tags` de entries.yaml. */
  tags: z.array(text).min(1),
});

export const profileSchema = z.strictObject({
  name: text,
  role: bilingual(80),
  pitch: bilingual(160),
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
  languages: z
    .array(
      z.strictObject({
        code: z.string().regex(/^[a-z]{2}$/, 'Código ISO 639-1 (es, en…)'),
        name: bilingual(30),
        level: orTodo(z.enum(['native', 'C2', 'C1', 'B2', 'B1', 'A2', 'A1'])),
      }),
    )
    .min(1),
  cv: z.strictObject({ es: cvPath, en: cvPath }),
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
export type SkillGroup = z.infer<typeof skillGroupSchema>;
