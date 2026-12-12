import type { Entry } from './entries.schema';
import type { Profile } from './profile.schema';

/**
 * Forma del contenido ya validado que `scripts/validate-content.mjs` escribe en
 * `src/content/generated/content.ts` (gitignored). Solo tipos: el bundle no lleva zod ni un parser YAML.
 */
export interface SiteContent {
  readonly profile: Profile;
  readonly entries: readonly Entry[];
  /** Fecha ISO (UTC) del build que generó el contenido. */
  readonly builtAt: string;
  /** Rutas relativas de las variantes de la foto (`img/<name>-176.avif`, …). */
  readonly photoVariants: readonly string[];
}
