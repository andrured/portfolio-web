import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Placeholder del scaffold: las secciones reales llegan en la fase de UI. */
@Component({
  selector: 'app-home',
  template: `
    <main class="mx-auto max-w-[1200px] px-4 py-12 md:px-6">
      <p class="font-mono text-xs tracking-[0.06em] text-fg-subtle uppercase" i18n="@@home.meta">
        Portafolio · en construcción
      </p>
      <h1 class="mt-2 text-[40px]/[44px] font-medium tracking-[-0.02em]" i18n="@@home.title">
        Andrés Hernández
      </h1>
      <p class="mt-3 text-[15px]/6 text-fg-muted" i18n="@@home.role">
        AppSec / DevSecOps · Red Team
      </p>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {}
