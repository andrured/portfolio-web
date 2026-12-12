import { LOCALE_ID, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { LangToggle } from './lang-toggle';

@Component({ template: '' })
class Blank {}

async function setup(locale = 'es') {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '**', component: Blank }]),
      { provide: LOCALE_ID, useValue: locale },
    ],
  });
  const router = TestBed.inject(Router);
  const fixture = TestBed.createComponent(LangToggle);
  fixture.detectChanges();
  const links = () =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a')).map((a) => ({
      href: a.getAttribute('href'),
      current: a.getAttribute('aria-current'),
      hreflang: a.getAttribute('hreflang'),
    }));
  return { router, fixture, links };
}

describe('LangToggle', () => {
  afterEach(() => {
    window.location.hash = '';
  });

  it('links to the same route in both locales, keeping query and fragment', async () => {
    const { router, fixture, links } = await setup();
    await router.navigateByUrl('/dev/ui?x=1#frag');
    fixture.detectChanges();

    expect(links().map((l) => l.href)).toEqual(['/es/dev/ui?x=1#frag', '/en/dev/ui?x=1#frag']);
    expect(links().map((l) => l.hreflang)).toEqual(['es', 'en']);
  });

  it('uses /es/ and /en/ for the home route', async () => {
    const { fixture, links } = await setup();
    fixture.detectChanges();
    expect(links().map((l) => l.href)).toEqual(['/es/', '/en/']);
  });

  it('marks the active locale with aria-current', async () => {
    const { links } = await setup('en');
    expect(links().map((l) => l.current)).toEqual([null, 'true']);
  });

  it('follows hashchange events', async () => {
    const { fixture, links } = await setup();
    window.location.hash = '#skills';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    fixture.detectChanges();
    expect(links().map((l) => l.href)).toEqual(['/es/#skills', '/en/#skills']);
  });
});
