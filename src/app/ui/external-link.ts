import { Component, computed, input } from '@angular/core';
import { buttonClasses } from './button';

export type ExternalLinkVariant = 'inline' | 'title' | 'button';

const CLASSES: Record<ExternalLinkVariant, string> = {
  inline:
    'inline-flex items-center gap-1 text-secondary text-fg-muted underline-offset-4 hover:text-fg hover:underline motion-safe:transition-[color,background-color,border-color] motion-safe:duration-150 motion-safe:ease-out',
  title: 'inline-flex items-baseline gap-1.5 underline-offset-4 hover:underline',
  button: buttonClasses('secondary'),
};

/** Solo `https:` y sin credenciales embebidas; cualquier otra cosa no se renderiza como enlace. */
function toSafeHttps(href: string): string | null {
  try {
    const url = new URL(href);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

/** Enlace externo: nueva pestaña, `noopener noreferrer`, ícono ↗ y aviso para lectores de pantalla. */
@Component({
  selector: 'app-external-link',
  template: `
    @if (safeHref(); as url) {
      <a [href]="url" target="_blank" rel="noopener noreferrer" [class]="classes()">
        <span>{{ label() }}</span>
        <svg
          class="size-3.5 shrink-0"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M5 11 11 5M6 5h5v5" />
        </svg>
        <span class="sr-only" i18n="@@ui.externalLink.newTab">(abre en otra pestaña)</span>
      </a>
    }
  `,
})
export class ExternalLink {
  readonly href = input.required<string>();
  readonly label = input.required<string>();
  readonly variant = input<ExternalLinkVariant>('inline');

  protected readonly safeHref = computed(() => toSafeHttps(this.href()));
  protected readonly classes = computed(() => CLASSES[this.variant()]);
}
