import { Component, computed, input } from '@angular/core';
import type { EntryType } from '../../content/entries.schema';

const LABELS: Record<EntryType, string> = {
  project: $localize`:@@ui.badge.project:Proyecto`,
  writeup: $localize`:@@ui.badge.writeup:Write-up`,
  lab: $localize`:@@ui.badge.lab:Lab`,
  cert: $localize`:@@ui.badge.cert:Certificación`,
};

/** Etiqueta mono con el tipo de entrada. */
@Component({
  selector: 'app-badge',
  template: '{{ label() }}',
  host: { class: 'meta inline-flex items-center rounded-sm border border-line px-1.5 py-0.5' },
})
export class Badge {
  readonly type = input.required<EntryType>();
  protected readonly label = computed(() => LABELS[this.type()]);
}
