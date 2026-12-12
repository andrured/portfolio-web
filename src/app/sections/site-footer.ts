import { Component, computed, input } from '@angular/core';
import { injectLang } from '../core/locale';

/** Pie de página: nombre, fecha del último build y enlace a la política de seguridad. */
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
      <!--
        Ruta ABSOLUTA a propósito (única excepción a la regla de rutas relativas): security.txt vive en
        la raíz del sitio (RFC 9116), no bajo /es/ ni /en/; Amplify lo sirve con un rewrite.
      -->
      <p class="meta">
        <a class="underline-offset-4 hover:text-fg hover:underline" href="/.well-known/security.txt"
          >security.txt<span class="sr-only" i18n="@@home.footer.security.hint">
            (política de divulgación de vulnerabilidades)</span
          ></a
        >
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
