import { DOCUMENT, ViewportScroller, isPlatformBrowser } from '@angular/common';
import {
  ApplicationRef,
  PLATFORM_ID,
  type EnvironmentProviders,
  inject,
  provideAppInitializer,
} from '@angular/core';

/** `#certificaciones` → `certificaciones` (decodificado); `''` si no hay ancla válida. */
export function anchorId(hash: string): string {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  try {
    return decodeURIComponent(raw);
  } catch {
    return '';
  }
}

/**
 * El Router descarta el evento de scroll de la navegación inicial mientras hidrata
 * (`isHydrating` en su scroller), así que al cargar `/en/#certificaciones` por un enlace (p. ej. el
 * toggle de idioma) ninguna lógica desplaza a la sección. Cuando la app queda estable se hace el
 * desplazamiento a mano, instantáneo (sin smooth, por lo que respeta `prefers-reduced-motion`) y con
 * el offset de la cabecera sticky que ya configura `ViewportScroller.setOffset`.
 */
export function provideInitialAnchorScroll(): EnvironmentProviders {
  return provideAppInitializer(() => {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const doc = inject(DOCUMENT);
    const scroller = inject(ViewportScroller);
    void inject(ApplicationRef)
      .whenStable()
      .then(() => {
        const id = anchorId(doc.defaultView?.location.hash ?? '');
        if (id && doc.getElementById(id)) scroller.scrollToAnchor(id, { behavior: 'instant' });
      });
  });
}
