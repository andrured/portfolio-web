import { Component, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { Entry } from '../../content/entries.schema';
import {
  DEFAULT_QUERY,
  PROJECT_FILTERS,
  filterCounts,
  filterEntries,
  knownTags,
  parseProjectQuery,
  type ProjectFilter,
} from '../core/home-data';
import { Button } from '../ui/button';
import { EntryCard } from '../ui/entry-card';
import { SectionHeader } from '../ui/section-header';

const FILTER_LABELS: Readonly<Record<ProjectFilter, string>> = {
  all: $localize`:@@home.projects.filter.all:Todo`,
  dev: $localize`:@@home.projects.filter.dev:Desarrollo`,
  security: $localize`:@@home.projects.filter.security:Ciberseguridad`,
  writeup: $localize`:@@home.projects.filter.writeup:Write-ups`,
  lab: $localize`:@@home.projects.filter.lab:Labs`,
};

const EMPTY_MESSAGES: Readonly<Record<ProjectFilter, string>> = {
  all: $localize`:@@home.projects.empty.all:Todavía no hay nada publicado aquí.`,
  dev: $localize`:@@home.projects.empty.dev:Todavía no hay proyectos de desarrollo publicados.`,
  security: $localize`:@@home.projects.empty.security:Todavía no hay entradas de ciberseguridad publicadas.`,
  writeup: $localize`:@@home.projects.empty.writeup:Todavía no hay write-ups publicados.`,
  lab: $localize`:@@home.projects.empty.lab:Todavía no hay labs documentados.`,
};

/**
 * Proyectos y documentación: filtros sincronizados con la URL (`?f=dev|security|writeup|lab`, `?tag=`)
 * y grid bento. Los filtros son enlaces reales (teclado, botón atrás, enlaces compartibles).
 *
 * SSG prerenderiza el estado sin filtros. Hasta que la hidratación termina se renderiza ese mismo
 * estado, y solo después se aplica el de la URL: así el DOM hidratado coincide con el prerenderizado.
 */
@Component({
  selector: 'app-projects',
  imports: [RouterLink, Button, EntryCard, SectionHeader],
  template: `
    <section id="proyectos" class="scroll-mt-24" aria-labelledby="projects-title">
      <app-section-header
        [index]="index()"
        [label]="label"
        [heading]="heading"
        [lead]="lead"
        headingId="projects-title"
      />

      <nav class="mt-8" aria-label="Filtros" i18n-aria-label="@@home.projects.filters">
        <ul class="flex flex-wrap items-center gap-2">
          @for (item of filters(); track item.value) {
            <li>
              <a
                class="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-secondary motion-safe:transition-[color,background-color,border-color] motion-safe:duration-150 motion-safe:ease-out"
                [class]="
                  item.active
                    ? 'border-line-strong bg-surface-3 text-fg'
                    : 'border-line text-fg-muted hover:bg-surface-2 hover:text-fg'
                "
                routerLink="."
                [queryParams]="{ f: item.value === 'all' ? null : item.value }"
                queryParamsHandling="merge"
                fragment="proyectos"
                [attr.aria-current]="item.active ? 'true' : null"
              >
                <span>{{ item.label }}</span>
                <span
                  class="font-mono text-meta tabular-nums"
                  [class]="item.active ? 'text-fg-muted' : 'text-fg-subtle'"
                  >{{ item.count }}</span
                >
              </a>
            </li>
          }
        </ul>
        @if (query().tag; as tag) {
          <p class="mt-3 flex flex-wrap items-center gap-2 text-secondary text-fg-muted">
            <span i18n="@@home.projects.tag">Etiqueta:</span>
            <span class="font-mono text-meta text-fg">{{ tag }}</span>
            <a
              class="rounded-sm text-fg-muted underline underline-offset-4 hover:text-fg"
              routerLink="."
              [queryParams]="{ tag: null }"
              queryParamsHandling="merge"
              fragment="proyectos"
              i18n="@@home.projects.clearTag"
              >Quitar etiqueta</a
            >
          </p>
        }
      </nav>

      <p class="sr-only" role="status" aria-live="polite">
        <span i18n="@@home.projects.results">{visible().length, plural,
          =0 {Sin resultados}
          =1 {1 resultado}
          other {{{ visible().length }} resultados}
        }</span>
      </p>

      @if (visible().length) {
        <div
          class="mt-6 grid grid-flow-dense grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3"
          role="list"
        >
          @for (entry of visible(); track entry.id) {
            @if (mediaPlaceholder()) {
              <app-entry-card role="listitem" [entry]="entry">
                <div
                  appEntryMedia
                  class="grid size-full place-items-center bg-surface-2 bg-[repeating-linear-gradient(0deg,var(--color-line)_0_1px,transparent_1px_24px),repeating-linear-gradient(90deg,var(--color-line)_0_1px,transparent_1px_24px)]"
                >
                  <span class="meta">{{ entry.type }}</span>
                </div>
              </app-entry-card>
            } @else {
              <app-entry-card role="listitem" [entry]="entry" />
            }
          }
        </div>
      } @else {
        <div
          class="mt-6 flex flex-col items-start gap-4 rounded-lg border border-dashed border-line-strong p-6 md:items-center md:p-10 md:text-center"
        >
          <p class="text-body text-fg-muted">{{ emptyMessage() }}</p>
          @if (query().tag) {
            <a
              appButton
              variant="secondary"
              routerLink="."
              [queryParams]="{ tag: null }"
              queryParamsHandling="merge"
              fragment="proyectos"
              i18n="@@home.projects.clearTag"
              >Quitar etiqueta</a
            >
          } @else if (query().filter !== 'all') {
            <a
              appButton
              variant="secondary"
              routerLink="."
              [queryParams]="{ f: null }"
              queryParamsHandling="merge"
              fragment="proyectos"
              i18n="@@home.projects.seeAll"
              >Ver todo</a
            >
          }
        </div>
      }
    </section>
  `,
  host: { class: 'block' },
})
export class Projects {
  readonly entries = input.required<readonly Entry[]>();
  readonly index = input.required<string>();
  /** Solo QA (`/dev/home`): sustituye la imagen por un placeholder CSS, sin pedir archivos. */
  readonly mediaPlaceholder = input(false);

  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  /** Falso hasta que la hidratación termina: hasta entonces se muestra el estado prerenderizado. */
  private readonly hydrated = signal(false);

  protected readonly label = $localize`:@@home.projects.label:Proyectos`;
  protected readonly heading = $localize`:@@home.projects.heading:Proyectos y documentación`;
  protected readonly lead = $localize`:@@home.projects.lead:Demos, repositorios y write-ups. Cada enlace abre en otra pestaña.`;

  constructor() {
    afterNextRender(() => this.hydrated.set(true));
  }

  private readonly tags = computed(() => knownTags(this.entries()));

  protected readonly query = computed(() =>
    this.hydrated() ? parseProjectQuery(this.params(), this.tags()) : DEFAULT_QUERY,
  );

  protected readonly visible = computed(() => filterEntries(this.entries(), this.query()));

  protected readonly filters = computed(() => {
    const counts = filterCounts(this.entries(), this.query().tag);
    const active = this.query().filter;
    return PROJECT_FILTERS.map((value) => ({
      value,
      label: FILTER_LABELS[value],
      count: counts[value],
      active: value === active,
    }));
  });

  protected readonly emptyMessage = computed(() => {
    const { filter, tag } = this.query();
    if (!tag) return EMPTY_MESSAGES[filter];
    const label = FILTER_LABELS[filter];
    return $localize`:@@home.projects.empty.tag:Sin resultados para «${tag}:tag:» en ${label}:filter:`;
  });
}
