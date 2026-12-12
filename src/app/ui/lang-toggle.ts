import { DOCUMENT } from '@angular/common';
import { Component, LOCALE_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';

type Lang = 'es' | 'en';

const LANGS: readonly { code: Lang; label: string; name: string }[] = [
  { code: 'es', label: 'ES', name: 'Español' },
  { code: 'en', label: 'EN', name: 'English' },
];

/** Separa `/ruta?query#fragmento` en ruta+query y fragmento. */
function splitUrl(url: string): { base: string; hash: string } {
  const i = url.indexOf('#');
  return i === -1 ? { base: url, hash: '' } : { base: url.slice(0, i), hash: url.slice(i) };
}

/**
 * Selector ES | EN con enlaces reales a `/es/…` y `/en/…` que conservan ruta, query y ancla.
 * Cada locale es un build distinto, así que el cambio es navegación completa, no del router.
 */
@Component({
  selector: 'app-lang-toggle',
  template: `
    <nav aria-label="Idioma" i18n-aria-label="@@ui.langToggle.label">
      <ul class="flex items-center rounded-md border border-line-strong p-0.5">
        @for (lang of links(); track lang.code) {
          <li>
            <a
              class="inline-flex h-7 min-w-9 items-center justify-center rounded-sm px-2 font-mono text-meta tracking-[0.06em] motion-safe:transition-[color,background-color,border-color] motion-safe:duration-150 motion-safe:ease-out"
              [class]="
                lang.active
                  ? 'bg-surface-3 text-fg'
                  : 'text-fg-muted hover:bg-surface-2 hover:text-fg'
              "
              [href]="lang.href"
              [attr.hreflang]="lang.code"
              [attr.lang]="lang.code"
              [attr.aria-current]="lang.active ? 'true' : null"
              >{{ lang.label }}<span class="sr-only"> · {{ lang.name }}</span></a
            >
          </li>
        }
      </ul>
    </nav>
  `,
  host: { class: 'inline-block', '(window:hashchange)': 'readHash()' },
})
export class LangToggle {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly locale: Lang = inject(LOCALE_ID).startsWith('en') ? 'en' : 'es';

  private readonly initial = splitUrl(this.router.url);
  /** Ruta + query actuales del router (sin prefijo de locale, que vive en el `<base href>`). */
  private readonly base = signal(this.initial.base);
  private readonly hash = signal(this.document.defaultView?.location.hash || this.initial.hash);

  protected readonly links = computed(() => {
    const base = this.base();
    const hash = this.hash();
    return LANGS.map((lang) => ({
      ...lang,
      href: `/${lang.code}${base}${hash}`,
      active: lang.code === this.locale,
    }));
  });

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        const { base, hash } = splitUrl(event.urlAfterRedirects);
        this.base.set(base);
        this.hash.set(hash);
      }
    });
  }

  protected readHash(): void {
    this.hash.set(this.document.defaultView?.location.hash ?? '');
  }
}
