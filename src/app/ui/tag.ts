import { Component } from '@angular/core';

/** Tag de stack o herramienta. El texto se proyecta. */
@Component({
  selector: 'app-tag',
  template: '<ng-content />',
  host: {
    class:
      'inline-flex items-center rounded-sm border border-line bg-surface-2 px-2 py-0.5 font-mono text-meta text-fg-muted',
  },
})
export class Tag {}
