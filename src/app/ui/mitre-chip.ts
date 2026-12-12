import { Component, computed, signal } from '@angular/core';
import { input } from '@angular/core';
import { mitreName } from '../core/mitre-catalog';

/**
 * Chip mono con el ID de una técnica ATT&CK. Si el ID está en el catálogo muestra un tooltip CSS
 * (hover y foco de teclado) y el nombre forma parte del nombre accesible. Esc lo descarta (WCAG 1.4.13).
 */
@Component({
  selector: 'app-mitre-chip',
  template: `
    <span
      class="inline-flex items-center rounded-sm border border-line px-1.5 py-0.5 font-mono text-meta text-fg-muted"
      [class.cursor-help]="name()"
      [attr.tabindex]="name() ? 0 : null"
      [attr.role]="name() ? 'img' : null"
      [attr.aria-label]="label()"
      >{{ techniqueId() }}</span
    >
    @if (name(); as technique) {
      <span
        aria-hidden="true"
        class="pointer-events-none absolute bottom-full left-0 z-10 mb-1.5 hidden w-max max-w-[min(16rem,calc(100vw-2rem))] rounded-sm border border-line-strong bg-surface-3 px-2 py-1 text-secondary text-fg group-focus-within:block group-hover:block"
        [class.invisible]="dismissed()"
        >{{ technique }}</span
      >
    }
  `,
  host: {
    class: 'group relative inline-flex',
    '(keydown.escape)': 'dismissed.set(true)',
    '(mouseleave)': 'dismissed.set(false)',
    '(focusout)': 'dismissed.set(false)',
  },
})
export class MitreChip {
  /** ID de técnica: `T1234` o `T1234.001`. */
  readonly techniqueId = input.required<string>();

  protected readonly dismissed = signal(false);
  protected readonly name = computed(() => mitreName(this.techniqueId()));
  protected readonly label = computed(() => {
    const id = this.techniqueId();
    const name = this.name();
    return name ? $localize`:@@ui.mitre.label:Técnica ATT&CK ${id}:id: — ${name}:name:` : null;
  });
}
