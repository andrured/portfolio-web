import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import type { Entry } from '../../content/entries.schema';
import { injectLang } from '../core/locale';
import { ExternalLink } from './external-link';

/** Tarjeta de certificación: badge, título, resumen, fecha, Verificar ↗ y Qué demostré ↗. */
@Component({
  selector: 'app-cert-card',
  imports: [NgOptimizedImage, ExternalLink],
  template: `
    <article
      class="flex h-full flex-col gap-4 rounded-lg border border-line bg-surface-1 p-4 hover:border-line-strong focus-within:border-line-strong motion-safe:transition-[border-color] motion-safe:duration-150 motion-safe:ease-out"
      [attr.aria-labelledby]="titleId()"
    >
      <div class="flex items-start gap-4">
        <div class="size-16 shrink-0 overflow-hidden rounded-md border border-line bg-surface-2">
          <ng-content select="[appCertMedia]">
            <img
              class="size-full object-contain p-2"
              [ngSrc]="entry().preview.image"
              width="64"
              height="64"
              alt=""
            />
          </ng-content>
        </div>
        <div class="min-w-0">
          <p class="meta">
            <span i18n="@@ui.certCard.kind">Certificación</span>
            @if (entry().issuer; as issuer) {
              <span aria-hidden="true"> · </span>
              <span>{{ issuer }}</span>
            }
            <span aria-hidden="true"> · </span>
            <time [attr.datetime]="entry().date">{{ dateLabel() }}</time>
          </p>
          <h3 class="mt-1 text-h3 font-medium text-fg" [id]="titleId()">{{ title() }}</h3>
        </div>
      </div>
      <p class="text-secondary text-fg-muted">{{ summary() }}</p>
      <ul class="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3">
        @if (entry().links.verify; as href) {
          <li>
            <app-external-link [href]="href" [label]="verifyLabel" />
          </li>
        }
        @if (entry().links.docs; as href) {
          <li>
            <app-external-link [href]="href" [label]="provedLabel" />
          </li>
        }
      </ul>
    </article>
  `,
  host: { class: 'block h-full' },
})
export class CertCard {
  readonly entry = input.required<Entry>();

  private readonly lang = injectLang();

  protected readonly verifyLabel = $localize`:@@ui.certCard.verify:Verificar`;
  protected readonly provedLabel = $localize`:@@ui.certCard.proved:Qué demostré`;

  protected readonly title = computed(() => this.entry().title[this.lang]);
  protected readonly summary = computed(() => this.entry().summary[this.lang]);
  protected readonly titleId = computed(() => `cert-${this.entry().id}-title`);
  protected readonly dateLabel = computed(() =>
    new Intl.DateTimeFormat(this.lang, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${this.entry().date}-01T00:00:00Z`),
    ),
  );
}
