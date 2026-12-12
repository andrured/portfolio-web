import { Component, input } from '@angular/core';

/** Encabezado de sección: metadata mono (`02 / SKILLS`) + H2 + línea de contexto. */
@Component({
  selector: 'app-section-header',
  template: `
    <p class="meta">{{ index() }} / {{ label() }}</p>
    <h2 class="mt-2 text-h2 font-medium text-fg" [attr.id]="headingId() ?? null">
      {{ heading() }}
    </h2>
    @if (lead()) {
      <p class="mt-2 max-w-prose text-secondary text-fg-muted">{{ lead() }}</p>
    }
  `,
  host: { class: 'block' },
})
export class SectionHeader {
  readonly index = input.required<string>();
  readonly label = input.required<string>();
  readonly heading = input.required<string>();
  readonly lead = input<string>();
  readonly headingId = input<string>();
}
