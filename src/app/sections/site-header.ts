import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LangToggle } from '../ui/lang-toggle';

export interface NavItem {
  /** Ancla (`id` de la sección). */
  id: string;
  label: string;
}

/** Cabecera: nombre, anclas a las secciones presentes y selector de idioma. */
@Component({
  selector: 'app-site-header',
  imports: [RouterLink, LangToggle],
  template: `
    <div class="mx-auto flex max-w-page flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 md:px-6">
      <p class="order-1 min-w-0 truncate text-secondary font-medium text-fg">{{ name() }}</p>
      <nav
        class="order-3 w-full md:order-2 md:ml-auto md:w-auto"
        aria-label="Secciones"
        i18n-aria-label="@@home.nav.label"
      >
        <ul class="flex flex-wrap gap-x-4 gap-y-1">
          @for (item of items(); track item.id) {
            <li>
              <a
                class="inline-flex h-8 items-center rounded-sm text-secondary text-fg-muted hover:text-fg motion-safe:transition-colors motion-safe:duration-150 motion-safe:ease-out"
                routerLink="."
                queryParamsHandling="preserve"
                [fragment]="item.id"
                >{{ item.label }}</a
              >
            </li>
          }
        </ul>
      </nav>
      <app-lang-toggle class="order-2 ml-auto md:order-3 md:ml-0" />
    </div>
  `,
  host: {
    class: 'block border-b border-line bg-bg/95 md:sticky md:top-0 md:z-20 md:backdrop-blur',
  },
})
export class SiteHeader {
  readonly name = input.required<string>();
  readonly items = input.required<readonly NavItem[]>();
}
