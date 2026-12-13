import { ViewportScroller } from '@angular/common';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { provideInitialAnchorScroll } from './core/initial-anchor-scroll';
import { provideClientHydration, withNoIncrementalHydration } from '@angular/platform-browser';

/**
 * El router hace `scrollTo(top - offset)` y por eso ignora `scroll-margin-top`. El offset es la altura
 * de la cabecera cuando es sticky (desde md) más 16 px de aire.
 */
function anchorOffset(): [number, number] {
  const header = globalThis.document?.querySelector('app-site-header');
  const sticky = header && getComputedStyle(header).position === 'sticky';
  return [0, (sticky ? header.getBoundingClientRect().height : 0) + 16];
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Las anclas (#proyectos…) y los filtros (?f=…#proyectos) desplazan a la sección.
    provideRouter(
      routes,
      withInMemoryScrolling({
        anchorScrolling: 'enabled',
        scrollPositionRestoration: 'enabled',
      }),
    ),
    provideAppInitializer(() => inject(ViewportScroller).setOffset(anchorOffset)),
    // Ancla de la carga inicial (el Router la omite al hidratar); debe ir tras setOffset.
    provideInitialAnchorScroll(),
    // Sin hidratación incremental (ni su event replay): así el HTML no lleva scripts inline y la CSP
    // puede ser script-src 'self' sin hashes. No se usa @defer (hydrate …) en la app.
    provideClientHydration(withNoIncrementalHydration()),
  ],
};
