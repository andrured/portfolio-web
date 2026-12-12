import { Component, computed, input } from '@angular/core';
import type { HomeMetrics } from '../core/home-data';
import { Reveal } from '../ui/reveal';
import { Stat } from '../ui/stat';

/** Clases completas: Tailwind no detecta nombres armados en tiempo de ejecución. */
const COLUMNS: Readonly<Record<number, string>> = {
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
  4: 'lg:grid-cols-4',
};

/** Menos de dos métricas con datos dejarían la franja casi vacía: en ese caso no se muestra. */
const MIN_VISIBLE = 2;

/** Métricas calculadas desde `entries.yaml`. Las que valen 0 se omiten. */
@Component({
  selector: 'app-stats',
  imports: [Stat, Reveal],
  template: `
    @if (visible().length >= minVisible) {
      <ul
        class="grid grid-cols-2 gap-3 md:gap-4"
        [class]="columns()"
        aria-label="Métricas"
        i18n-aria-label="@@home.stats.label"
      >
        @for (stat of visible(); track stat.key; let i = $index) {
          <li class="rounded-lg border border-line bg-surface-1 p-4" appReveal [revealStep]="i">
            <app-stat [value]="stat.value" [label]="stat.label" />
          </li>
        }
      </ul>
    }
  `,
  host: { class: 'block empty:hidden' },
})
export class Stats {
  readonly metrics = input.required<HomeMetrics>();

  protected readonly minVisible = MIN_VISIBLE;

  protected readonly columns = computed(
    () => COLUMNS[Math.min(this.visible().length, 4)] ?? COLUMNS[2],
  );

  protected readonly visible = computed(() => {
    const m = this.metrics();
    return [
      { key: 'certs', value: m.certs, label: $localize`:@@home.stats.certs:Certificaciones` },
      { key: 'labs', value: m.labs, label: $localize`:@@home.stats.labs:Labs documentados` },
      { key: 'projects', value: m.projects, label: $localize`:@@home.stats.projects:Proyectos` },
      {
        key: 'techniques',
        value: m.techniques,
        label: $localize`:@@home.stats.techniques:Técnicas ATT&CK únicas`,
      },
    ].filter((stat) => stat.value > 0);
  });
}
