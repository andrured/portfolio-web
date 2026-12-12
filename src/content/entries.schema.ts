import { z } from 'zod';

/** Fuente de verdad del tipo de `entries.yaml`. La valida `scripts/validate-entries.mjs` en `prebuild` y en `check`. */

const text = z.string().trim().min(1);

const bilingual = (max?: number) => {
  const field = max ? text.max(max, `Máximo ${max} caracteres`) : text;
  return z.strictObject({ es: field, en: field });
};

/** https, sin credenciales embebidas (`https://github.com@evil.com`) ni espacios. Igual que en profile.schema.ts. */
const httpsUrl = z
  .url({ protocol: /^https$/, error: 'Solo se permiten URLs https://' })
  .refine(hasNoCredentialsOrSpaces, 'La URL no puede llevar usuario/contraseña ni espacios');

function hasNoCredentialsOrSpaces(value: string): boolean {
  if (/\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.username === '' && url.password === '';
  } catch {
    return false;
  }
}

/** Carpeta en public/ y extensiones permitidas. `.png` en previews es solo fallback temporal (skill add-entry). */
const PREVIEW_IMAGE = ['previews', ['avif', 'webp', 'png']] as const;
const CERT_IMAGE = ['certs', ['png', 'svg', 'webp', 'avif']] as const;

export const mitreIdSchema = z
  .string()
  .regex(/^T\d{4}(\.\d{3})?$/, 'ID ATT&CK inválido (T1234 o T1234.001)');

export const entrySchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'El id debe ser kebab-case'),
    type: z.enum(['project', 'writeup', 'lab', 'cert']),
    category: z.enum(['dev', 'security']),
    featured: z.boolean(),
    date: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'La fecha debe ser YYYY-MM'),
    title: bilingual(),
    summary: bilingual(140),
    /** Emisor de la certificación. Obligatorio si `type` es `cert`. */
    issuer: text.max(60, 'Máximo 60 caracteres').optional(),
    // Hasta 3 puntos clave por idioma; solo los muestran las tarjetas destacadas.
    highlights: z
      .strictObject({
        es: z.array(text.max(120)).min(1).max(3),
        en: z.array(text.max(120)).min(1).max(3),
      })
      .refine((h) => h.es.length === h.en.length, 'es y en deben tener el mismo número de puntos')
      .optional(),
    // Rutas relativas, SIN "/" inicial: cada locale (/es/, /en/) lleva su copia de public/.
    // El formato exacto según `type` se valida abajo, en superRefine.
    preview: z.strictObject({
      image: z
        .string()
        .regex(
          /^(previews|certs)\/[^/]+$/,
          'Usa previews/<id>.<ext> o certs/<id>.<ext> (sin "/" inicial)',
        ),
      video: z
        .string()
        .regex(/^previews\/[a-z0-9-]+\.webm$/, 'Usa previews/<id>.webm')
        .optional(),
    }),
    links: z
      .strictObject({
        demo: httpsUrl.optional(),
        repo: httpsUrl.optional(),
        docs: httpsUrl.optional(),
        verify: httpsUrl.optional(),
      })
      .refine((links) => Object.values(links).some(Boolean), 'Debe tener al menos un enlace'),
    tags: z.array(text),
    mitre: z.array(mitreIdSchema).optional(),
  })
  .superRefine((entry, ctx) => {
    if (entry.type === 'cert' && !entry.issuer) {
      ctx.addIssue({
        code: 'custom',
        path: ['issuer'],
        message: 'Las certificaciones (type "cert") requieren `issuer` (p. ej. CyberWarFare Labs)',
      });
    }
    const [dir, exts] = entry.type === 'cert' ? CERT_IMAGE : PREVIEW_IMAGE;
    const expected = new RegExp(`^${dir}/${entry.id}\\.(${exts.join('|')})$`);
    if (!expected.test(entry.preview.image)) {
      ctx.addIssue({
        code: 'custom',
        path: ['preview', 'image'],
        message: `Para type "${entry.type}" usa ${dir}/${entry.id}.(${exts.join('|')})`,
      });
    }
    if (entry.preview.video && entry.preview.video !== `previews/${entry.id}.webm`) {
      ctx.addIssue({
        code: 'custom',
        path: ['preview', 'video'],
        message: `El video debe ser previews/${entry.id}.webm`,
      });
    }
  });

export const entriesSchema = z.array(entrySchema).superRefine((entries, ctx) => {
  const seen = new Set<string>();
  entries.forEach((entry, index) => {
    if (seen.has(entry.id)) {
      ctx.addIssue({ code: 'custom', path: [index, 'id'], message: `id duplicado: ${entry.id}` });
    }
    seen.add(entry.id);
  });
});

export type Entry = z.infer<typeof entrySchema>;
export type EntryType = Entry['type'];
export type EntryCategory = Entry['category'];
