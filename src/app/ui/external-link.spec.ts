import { TestBed } from '@angular/core/testing';
import { ExternalLink } from './external-link';

function render(href: string): HTMLElement {
  const fixture = TestBed.createComponent(ExternalLink);
  fixture.componentRef.setInput('href', href);
  fixture.componentRef.setInput('label', 'Demo');
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('ExternalLink', () => {
  it('renders a safe new-tab link with an icon and a hidden notice', () => {
    const anchor = render('https://example.com/a')?.querySelector('a');
    expect(anchor?.getAttribute('href')).toBe('https://example.com/a');
    expect(anchor?.target).toBe('_blank');
    expect(anchor?.rel).toBe('noopener noreferrer');
    expect(anchor?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(anchor?.querySelector('.sr-only')?.textContent).toContain('pestaña');
  });

  it.each(['http://example.com', 'javascript:alert(1)', 'https://user:pw@example.com', 'nope'])(
    'renders no link for %s',
    (href) => {
      expect(render(href).querySelector('a')).toBeNull();
    },
  );
});
