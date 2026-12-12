import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import type { Entry } from '../../content/entries.schema';
import type { Profile } from '../../content/profile.schema';
import { injectLang, isPlaceholder, type Lang } from '../core/locale';
import { Button } from '../ui/button';
import { ExternalLink } from '../ui/external-link';

type Level = Profile['languages'][number]['level'];

const LEVELS: Readonly<Record<string, string>> = {
  native: $localize`:@@home.level.native:Nativo`,
  C2: $localize`:@@home.level.c2:Dominio (C2)`,
  C1: $localize`:@@home.level.c1:Avanzado (C1)`,
  B2: $localize`:@@home.level.b2:Intermedio alto (B2)`,
  B1: $localize`:@@home.level.b1:Intermedio (B1)`,
  A2: $localize`:@@home.level.a2:Básico (A2)`,
  A1: $localize`:@@home.level.a1:Inicial (A1)`,
};

/** Ancho de render del avatar (px): las variantes 1x/2x se derivan de él. */
const PHOTO_SIZE = 176;

function levelLabel(level: Level): string | null {
  return isPlaceholder(level) ? null : (LEVELS[level] ?? level);
}

/** `img/andres-352.avif` → `img/andres-352.avif 2x`, solo para la extensión pedida. */
function srcset(variants: readonly string[], ext: string): string {
  return variants
    .flatMap((path) => {
      const match = new RegExp(`-(\\d+)\\.${ext}$`).exec(path);
      return match ? [{ path, density: Number(match[1]) / PHOTO_SIZE }] : [];
    })
    .sort((a, b) => a.density - b.density)
    .map(({ path, density }) => `${path} ${density}x`)
    .join(', ');
}

/** Hero: foto, nombre (único h1), rol, pitch, disponibilidad, CTAs y panel de estado. */
@Component({
  selector: 'app-hero',
  imports: [NgOptimizedImage, Button, ExternalLink],
  templateUrl: './hero.html',
  host: { class: 'block' },
})
export class Hero {
  readonly profile = input.required<Profile>();
  readonly certs = input.required<readonly Entry[]>();
  readonly lastLab = input<Entry>();
  readonly builtAt = input.required<string>();
  /** Rutas de `photoVariants(profile.photo.name)`. */
  readonly photoVariants = input.required<readonly string[]>();

  protected readonly lang: Lang = injectLang();
  private readonly document = inject(DOCUMENT);
  private copiedTimer: number | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearCopiedTimer());
  }

  protected readonly photoSize = PHOTO_SIZE;
  protected readonly avif = computed(() => srcset(this.photoVariants(), 'avif'));
  protected readonly webp = computed(() => srcset(this.photoVariants(), 'webp'));
  /** `src` del `<img>` (respaldo): la variante webp 1x. Las 2x salen de los `<source>`. */
  protected readonly fallbackSrc = computed(() => this.webp().split(' ')[0]);

  protected readonly availabilityDot = computed(() =>
    this.profile().availability.status === 'available' ? 'bg-ok' : 'bg-fg-subtle',
  );

  // --- CTAs ---

  /** CV del idioma actual primero (primario) y el otro después. Un CV pendiente (TODO) no se ofrece. */
  protected readonly cvs = computed(() => {
    const cv = this.profile().cv;
    const all = [
      {
        code: 'es' as const,
        href: cv.es,
        label: 'CV · ES',
        hint: $localize`:@@home.hero.cv.es:(descargar PDF, español)`,
      },
      {
        code: 'en' as const,
        href: cv.en,
        label: 'CV · EN',
        hint: $localize`:@@home.hero.cv.en:(descargar PDF, inglés)`,
      },
    ].filter((item) => !isPlaceholder(item.href));
    return [...all]
      .sort((a, b) => Number(b.code === this.lang) - Number(a.code === this.lang))
      .map((item, i) => ({
        ...item,
        variant: i === 0 ? ('primary' as const) : ('secondary' as const),
      }));
  });

  protected readonly links = computed(() => {
    const { github, linkedin } = this.profile().links;
    return [
      { key: 'github', label: 'GitHub', href: github },
      { key: 'linkedin', label: 'LinkedIn', href: linkedin },
    ].filter((link) => !isPlaceholder(link.href));
  });

  protected readonly email = computed(() => {
    const email = this.profile().email;
    return isPlaceholder(email) ? null : email;
  });

  // --- Copiar email (Clipboard API; si falla, abre el cliente de correo con mailto:) ---

  protected readonly feedback = signal('');
  protected readonly copied = signal(false);

  protected async copyEmail(): Promise<void> {
    const email = this.email();
    if (!email) return;
    try {
      await this.document.defaultView?.navigator.clipboard.writeText(email);
      this.copied.set(true);
      this.feedback.set($localize`:@@home.hero.copy.done:Email copiado al portapapeles.`);
      this.clearCopiedTimer();
      this.copiedTimer = this.document.defaultView?.setTimeout(() => this.copied.set(false), 2500);
    } catch {
      this.feedback.set(
        $localize`:@@home.hero.copy.fallback:No se pudo copiar; abriendo tu cliente de correo.`,
      );
      this.document.defaultView?.location.assign(`mailto:${email}`);
    }
  }

  private clearCopiedTimer(): void {
    if (this.copiedTimer !== undefined) {
      this.document.defaultView?.clearTimeout(this.copiedTimer);
      this.copiedTimer = undefined;
    }
  }

  // --- Panel de estado ---

  /** Desfase UTC de la zona horaria, calculado con la fecha del build para que SSR y cliente coincidan. */
  protected readonly timezone = computed(() => {
    const zone = this.profile().location.timezone;
    if (isPlaceholder(zone)) return null;
    try {
      const parts = new Intl.DateTimeFormat(this.lang, {
        timeZone: zone,
        timeZoneName: 'shortOffset',
      }).formatToParts(new Date(this.builtAt()));
      return parts.find((part) => part.type === 'timeZoneName')?.value ?? zone;
    } catch {
      return zone;
    }
  });

  protected readonly languages = computed(() =>
    this.profile().languages.map((language) => {
      const level = levelLabel(language.level);
      const detail = language.detail?.[this.lang];
      return {
        code: language.code,
        name: language.name[this.lang],
        meta: [level, detail].filter(Boolean).join(' · '),
      };
    }),
  );

  protected readonly lastLabInfo = computed(() => {
    const lab = this.lastLab();
    if (!lab) return null;
    return {
      title: lab.title[this.lang],
      date: new Intl.DateTimeFormat(this.lang, {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${lab.date}-01T00:00:00Z`)),
      datetime: lab.date,
      href: lab.links.docs,
    };
  });

  protected readonly certTitles = computed(() => this.certs().map((cert) => cert.title[this.lang]));
}
