import { Component, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Button } from '../../ui/button';

/** 404 por idioma: se prerenderiza en `<locale>/404/index.html` y cubre rutas desconocidas en cliente. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Button],
  template: `
    <main
      id="contenido"
      tabindex="-1"
      class="mx-auto focus:outline-none flex min-h-dvh max-w-page flex-col justify-center gap-4 px-4 py-12 md:px-6"
    >
      <p class="meta text-accent">404</p>
      <h1 class="text-hero font-semibold text-fg" i18n="@@notfound.title">Página no encontrada</h1>
      <p class="max-w-prose text-body text-fg-muted" i18n="@@notfound.body">
        La página que buscas no existe o cambió de lugar.
      </p>
      <div>
        <a appButton variant="primary" routerLink="/" i18n="@@notfound.home">Volver al inicio</a>
      </div>
    </main>
  `,
  host: { class: 'block' },
})
export class NotFound {
  constructor() {
    inject(Title).setTitle($localize`:@@notfound.doctitle:Página no encontrada · 404`);
    inject(Meta).updateTag({ name: 'robots', content: 'noindex' });
  }
}
