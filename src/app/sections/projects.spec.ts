import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Entry } from '../../content/entries.schema';
import { Projects } from './projects';

const ENTRIES: Entry[] = [
  {
    id: 'wu-one',
    type: 'writeup',
    category: 'security',
    featured: false,
    date: '2026-01',
    title: { es: 'Uno', en: 'One' },
    summary: { es: 's', en: 's' },
    preview: { image: 'previews/wu-one.avif' },
    links: { docs: 'https://example.com/x' },
    tags: ['Zod'],
  },
];

@Component({
  imports: [Projects],
  template: '<app-projects [entries]="entries" index="04" [mediaPlaceholder]="placeholder" />',
})
class Host {
  static placeholder = false;
  protected readonly placeholder = Host.placeholder;
  protected readonly entries = ENTRIES;
}

describe('Projects empty state', () => {
  async function open(url: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '', component: Host }])] });
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  it('names the tag and the filter and offers to clear the tag', async () => {
    const el = await open('/?f=lab&tag=Zod');
    const empty = el.querySelector('.border-dashed');
    expect(empty?.textContent).toContain('Sin resultados para «Zod» en Labs');
    expect(empty?.textContent).not.toContain('Todavía no hay labs documentados');
    expect(empty?.querySelector('a')?.textContent).toContain('Quitar etiqueta');
  });

  it('keeps the generic message when only a filter is active', async () => {
    const el = await open('/?f=lab');
    const empty = el.querySelector('.border-dashed');
    expect(empty?.textContent).toContain('Todavía no hay labs documentados');
    expect(empty?.querySelector('a')?.textContent).toContain('Ver todo');
  });
});

describe('Projects media', () => {
  async function render(placeholder: boolean): Promise<HTMLElement> {
    Host.placeholder = placeholder;
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '', component: Host }])] });
    const harness = await RouterTestingHarness.create('/');
    await harness.fixture.whenStable();
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  it('renders the real preview image when mediaPlaceholder is false', async () => {
    const img = (await render(false)).querySelector('app-entry-card img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('src')).toMatch(/previews\/wu-one\.avif$/);
  });

  it('renders only the placeholder when mediaPlaceholder is true', async () => {
    const el = await render(true);
    expect(el.querySelector('app-entry-card [appEntryMedia]')).not.toBeNull();
    expect(el.querySelector('app-entry-card img')).toBeNull();
    Host.placeholder = false;
  });
});
