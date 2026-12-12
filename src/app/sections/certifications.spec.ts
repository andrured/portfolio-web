import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Entry } from '../../content/entries.schema';
import { Certifications } from './certifications';

const CERT: Entry = {
  id: 'crta',
  type: 'cert',
  category: 'security',
  featured: false,
  date: '2026-01',
  title: { es: 'CRTA', en: 'CRTA' },
  summary: { es: 's', en: 's' },
  preview: { image: 'certs/crta.png' },
  links: { verify: 'https://example.com/v' },
  tags: ['Active Directory'],
};

@Component({
  imports: [Certifications],
  template: '<app-certifications [certs]="[cert]" index="05" [mediaPlaceholder]="placeholder()" />',
})
class Host {
  readonly placeholder = input(false);
  protected readonly cert = CERT;
}

describe('Certifications media', () => {
  function render(placeholder: boolean): HTMLElement {
    const fixture = TestBed.createComponent(Host);
    fixture.componentRef.setInput('placeholder', placeholder);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the real badge image when mediaPlaceholder is false', () => {
    const img = render(false).querySelector('app-cert-card img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('src')).toMatch(/certs\/crta\.png$/);
  });

  it('renders only the placeholder when mediaPlaceholder is true', () => {
    const el = render(true);
    expect(el.querySelector('app-cert-card [appCertMedia]')).not.toBeNull();
    expect(el.querySelector('app-cert-card img')).toBeNull();
  });
});
