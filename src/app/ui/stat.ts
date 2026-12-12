import { Component, input } from '@angular/core';

/** Número grande + etiqueta mono. Calcular el valor no es su responsabilidad. */
@Component({
  selector: 'app-stat',
  template: `
    <p class="text-h2 font-medium text-fg tabular-nums">{{ value() }}</p>
    <p class="meta mt-1">{{ label() }}</p>
  `,
  host: { class: 'block' },
})
export class Stat {
  readonly value = input.required<number>();
  readonly label = input.required<string>();
}
