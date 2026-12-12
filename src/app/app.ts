import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * Shell común a todas las páginas (home y 404): el enlace "saltar al contenido" es lo primero que
 * recibe el foco. `#contenido` es el `<main>` de cada página.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <a
      href="#contenido"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:border-line-strong focus:bg-surface-3 focus:px-4 focus:py-2 focus:text-secondary focus:text-fg"
      (click)="skip($event)"
      i18n="@@app.skip"
      >Saltar al contenido</a
    >
    <router-outlet />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly document = inject(DOCUMENT);

  /**
   * Con `<base href="/es/">` un `#contenido` plano navegaría fuera de la página actual (p. ej. en la 404),
   * así que se mueve el foco a mano; el `scroll-mt` del `<main>` respeta la cabecera sticky.
   */
  protected skip(event: Event): void {
    event.preventDefault();
    this.document.getElementById('contenido')?.focus();
  }
}
