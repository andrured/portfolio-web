import { Component, DestroyRef, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { ContentService } from '../../core/content';
import type { SiteContent } from '../../../content/site-content';
import { HomeView } from '../../sections/home-view';
import { FIXTURE_ENTRIES } from '../ui-showcase/fixtures';

/** Hitos falsos para ver la línea de tiempo en `/dev/home`. El perfil real no define `timeline`. */
const FIXTURE_TIMELINE: NonNullable<SiteContent['profile']['timeline']> = [
  {
    date: '2026',
    kind: 'education',
    label: { es: 'Hito de ejemplo (formación)', en: 'Sample milestone (education)' },
  },
  {
    date: '2025-06',
    kind: 'work',
    label: { es: 'Hito de ejemplo (trabajo)', en: 'Sample milestone (work)' },
  },
  {
    date: '2025-02',
    kind: 'cert',
    label: { es: 'Hito de ejemplo (certificación)', en: 'Sample milestone (certification)' },
  },
];

/**
 * `/dev/home`: el mismo home con entradas de fixture, para QA de las secciones que con datos reales
 * (0 entradas) quedan ocultas. Solo existe en desarrollo y no se indexa.
 */
@Component({
  selector: 'app-home-fixture',
  imports: [HomeView],
  template: '<app-home-view [content]="content" [mediaPlaceholder]="true" />',
})
export class HomeFixture {
  private readonly real = inject(ContentService).site();

  protected readonly content: SiteContent = {
    ...this.real,
    profile: { ...this.real.profile, timeline: FIXTURE_TIMELINE },
    entries: FIXTURE_ENTRIES,
  };

  constructor() {
    const meta = inject(Meta);
    const tag = meta.addTag({ name: 'robots', content: 'noindex' });
    inject(DestroyRef).onDestroy(() => {
      if (tag) meta.removeTagElement(tag);
    });
  }
}
