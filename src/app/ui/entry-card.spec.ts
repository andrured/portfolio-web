import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Entry } from '../../content/entries.schema';
import { EntryCard } from './entry-card';

const BASE: Entry = {
  id: 'fixture-showcase-spec',
  type: 'writeup',
  category: 'security',
  featured: false,
  date: '2026-01',
  title: { es: 'Título ES', en: 'Title EN' },
  summary: { es: 'Resumen ES', en: 'Summary EN' },
  preview: { image: 'previews/fixture-showcase-spec.avif' },
  links: {
    verify: 'https://example.com/verify',
    docs: 'https://example.com/docs',
    repo: 'https://example.com/repo',
  },
  tags: ['a', 'b', 'c', 'd', 'e', 'f'],
  mitre: ['T1558.003'],
  highlights: { es: ['Punto uno', 'Punto dos'], en: ['Point one', 'Point two'] },
};

function render(entry: Entry, locale = 'es'): HTMLElement {
  TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: locale }] });
  const fixture = TestBed.createComponent(EntryCard);
  fixture.componentRef.setInput('entry', entry);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('EntryCard', () => {
  it('links the title to demo > repo > docs > verify', () => {
    const title = (e: Entry) => render(e).querySelector('h3 a')?.getAttribute('href');
    expect(title(BASE)).toBe('https://example.com/repo');
    TestBed.resetTestingModule();
    const demo = { ...BASE, links: { ...BASE.links, demo: 'https://example.com/demo' } };
    expect(title(demo)).toBe('https://example.com/demo');
  });

  it('shows only the existing actions', () => {
    const el = render({ ...BASE, links: { docs: 'https://example.com/docs' } });
    expect(el.querySelectorAll('ul:last-of-type a')).toHaveLength(1);
  });

  it('shows up to 4 tags plus a +N counter', () => {
    const el = render(BASE);
    expect(el.querySelectorAll('app-tag')).toHaveLength(4);
    expect(el.textContent).toContain('+2');
    expect(el.textContent).toContain('2 etiquetas más');
  });

  it('shows no counter when there are 4 tags or fewer', () => {
    const el = render({ ...BASE, tags: ['a', 'b'] });
    expect(el.textContent).not.toContain('+');
  });

  it('localizes title and summary from LOCALE_ID', () => {
    expect(render(BASE, 'en').textContent).toContain('Title EN');
    TestBed.resetTestingModule();
    expect(render(BASE, 'es').textContent).toContain('Resumen ES');
  });

  it('renders MITRE chips and spans two columns when featured', () => {
    const el = render({ ...BASE, featured: true });
    expect(el.querySelectorAll('app-mitre-chip')).toHaveLength(1);
    expect(el.className).toContain('md:col-span-2');
  });

  it('shows localized highlights only when featured', () => {
    const featured = render({ ...BASE, featured: true }, 'en');
    expect(featured.textContent).toContain('Point one');
    expect(featured.textContent).toContain('Point two');
    TestBed.resetTestingModule();
    expect(render(BASE, 'en').textContent).not.toContain('Point one');
  });
});
