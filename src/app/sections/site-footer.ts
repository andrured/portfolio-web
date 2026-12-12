import { Component, computed, input } from '@angular/core';
import { injectLang } from '../core/locale';

/**
 * Pie de página: nombre y fecha del último build.
 * TODO(fase hardening de Amplify): enlazar `/.well-known/security.txt` cuando exista; hasta entonces
 * no se enlaza para no apuntar a un 404.
 */
@Component({
  selector: 'app-site-footer',
  template: `
    <div
      class="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 md:px-6"
    >
      <p class="meta">© {{ year() }} {{ name() }}</p>
      <p class="meta">
        <span i18n="@@home.footer.build">Último build</span>
        <time [attr.datetime]="builtAt()"> · {{ builtLabel() }}</time>
      </p>
    </div>
  `,
  host: { class: 'block border-t border-line' },
})
export class SiteFooter {
  readonly name = input.required<string>();
  /** Fecha ISO del build (`builtAt` del contenido generado). */
  readonly builtAt = input.required<string>();

  private readonly lang = injectLang();

  private readonly date = computed(() => new Date(this.builtAt()));
  protected readonly year = computed(() => this.date().getUTCFullYear());
  protected readonly builtLabel = computed(() =>
    new Intl.DateTimeFormat(this.lang, { dateStyle: 'long', timeZone: 'UTC' }).format(this.date()),
  );
}
