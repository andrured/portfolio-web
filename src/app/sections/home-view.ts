import { Component, computed, input } from '@angular/core';
import type { Entry } from '../../content/entries.schema';
import type { SiteContent } from '../../content/site-content';
import { computeMetrics, hasProjectGrid, latestLab } from '../core/home-data';
import { About } from './about';
import { Certifications } from './certifications';
import { Contact } from './contact';
import { Hero } from './hero';
import { Projects } from './projects';
import { SiteFooter } from './site-footer';
import { SiteHeader, type NavItem } from './site-header';
import { Skills } from './skills';
import { Stats } from './stats';
import { Reveal } from '../ui/reveal';

type SectionId = 'sobre-mi' | 'skills' | 'certificaciones' | 'proyectos' | 'contacto';

const NAV_LABELS: Readonly<Record<SectionId, string>> = {
  'sobre-mi': $localize`:@@home.nav.about:Sobre mí`,
  skills: $localize`:@@home.nav.skills:Skills`,
  certificaciones: $localize`:@@home.nav.certs:Certificaciones`,
  proyectos: $localize`:@@home.nav.projects:Proyectos`,
  contacto: $localize`:@@home.nav.contact:Contacto`,
};

/**
 * Composición del home. Recibe el contenido por `input()`, así lo alimentan tanto la página real
 * (contenido validado) como `/dev/home` (fixtures). Decide qué secciones existen según los datos.
 */
@Component({
  selector: 'app-home-view',
  imports: [
    About,
    Certifications,
    Contact,
    Hero,
    Projects,
    Reveal,
    SiteFooter,
    SiteHeader,
    Skills,
    Stats,
  ],
  template: `
    <app-site-header [name]="content().profile.name" [items]="nav()" />
    <main
      id="contenido"
      tabindex="-1"
      class="mx-auto flex max-w-page scroll-mt-24 flex-col gap-12 focus:outline-none px-4 py-12 md:gap-18 md:px-6 md:py-18"
    >
      <app-hero
        [profile]="content().profile"
        [certs]="certs()"
        [lastLab]="lastLab()"
        [builtAt]="content().builtAt"
        [photoVariants]="content().photoVariants"
      />
      <app-stats [metrics]="metrics()" />
      <app-about appReveal [profile]="content().profile" [index]="indexes()['sobre-mi']" />
      <app-skills
        [profile]="content().profile"
        [entries]="content().entries"
        [index]="indexes()['skills']"
      />
      @if (certs().length) {
        <app-certifications
          [certs]="certs()"
          [index]="indexes()['certificaciones']"
          [mediaPlaceholder]="mediaPlaceholder()"
        />
      }
      @if (hasProjects()) {
        <app-projects
          appReveal
          [entries]="content().entries"
          [index]="indexes()['proyectos']"
          [mediaPlaceholder]="mediaPlaceholder()"
        />
      }
      <app-contact appReveal [profile]="content().profile" [index]="indexes()['contacto']" />
    </main>
    <app-site-footer [name]="content().profile.name" [builtAt]="content().builtAt" />
  `,
  host: { class: 'block' },
})
export class HomeView {
  readonly content = input.required<SiteContent>();
  /** Solo QA (`/dev/home`): evita pedir imágenes que los fixtures no tienen. */
  readonly mediaPlaceholder = input(false);

  private readonly entries = computed(() => this.content().entries);

  protected readonly metrics = computed(() => computeMetrics(this.entries()));
  protected readonly certs = computed<Entry[]>(() =>
    this.entries().filter((entry) => entry.type === 'cert'),
  );
  protected readonly lastLab = computed(() => latestLab(this.entries()));
  /** Sin entradas que mostrar (ni siquiera con tag), la sección de proyectos no existe. */
  protected readonly hasProjects = computed(() => hasProjectGrid(this.entries()));

  /** Secciones presentes, en orden; numera sin saltos (`01 … 05`). */
  private readonly present = computed<SectionId[]>(() => [
    'sobre-mi',
    'skills',
    ...(this.certs().length ? (['certificaciones'] as const) : []),
    ...(this.hasProjects() ? (['proyectos'] as const) : []),
    'contacto',
  ]);

  protected readonly indexes = computed(() => {
    const result = {} as Record<SectionId, string>;
    this.present().forEach((id, i) => (result[id] = String(i + 1).padStart(2, '0')));
    return result;
  });

  protected readonly nav = computed<NavItem[]>(() =>
    this.present().map((id) => ({ id, label: NAV_LABELS[id] })),
  );
}
