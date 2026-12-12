import { Component, DestroyRef, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { EntryCard } from '../../ui/entry-card';
import { ExternalLink } from '../../ui/external-link';
import { LangToggle } from '../../ui/lang-toggle';
import { MitreChip } from '../../ui/mitre-chip';
import { SectionHeader } from '../../ui/section-header';
import { Stat } from '../../ui/stat';
import { Tag } from '../../ui/tag';
import { FIXTURE_ENTRIES } from './fixtures';

/** Galería interna de primitivos. Solo existe en desarrollo y no se indexa. */
@Component({
  selector: 'app-ui-showcase',
  imports: [Badge, Button, EntryCard, ExternalLink, LangToggle, MitreChip, SectionHeader, Stat, Tag],
  templateUrl: './ui-showcase.html',
  styleUrl: './ui-showcase.css',
})
export class UiShowcase {
  protected readonly entries = FIXTURE_ENTRIES;
  protected readonly colors = [
    'bg',
    'surface-1',
    'surface-2',
    'surface-3',
    'line',
    'line-strong',
    'fg',
    'fg-muted',
    'fg-subtle',
    'accent',
    'accent-fg',
    'dev',
    'ok',
    'danger',
  ];

  constructor() {
    const meta = inject(Meta);
    const tag = meta.addTag({ name: 'robots', content: 'noindex' });
    inject(DestroyRef).onDestroy(() => {
      if (tag) meta.removeTagElement(tag);
    });
  }
}
