import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Entry } from '../content/entries.schema';
import { content } from '../content/generated/content';
import type { SiteContent } from '../content/site-content';
import { App } from './app';
import { Home } from './pages/home/home';
import { HomeView } from './sections/home-view';

describe('App', () => {
  it('should create the app shell', async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });
});

describe('Home', () => {
  it('should render the name as the only h1 and the real pitch', async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelector('h1')?.textContent).toContain('Andrés Felipe Hernández Adams');
    expect(el.textContent).toContain(content.profile.pitch.es);
  });
});

describe('HomeView sections depend on the data', () => {
  const entry = (partial: Partial<Entry> & Pick<Entry, 'id' | 'type'>): Entry => ({
    category: 'security',
    featured: false,
    date: '2026-01',
    title: { es: partial.id, en: partial.id },
    summary: { es: 's', en: 's' },
    preview: { image: `previews/${partial.id}.avif` },
    links: { docs: 'https://example.com/x' },
    tags: [],
    ...partial,
  });

  async function render(
    entries: Entry[],
    profile: SiteContent['profile'] = content.profile,
  ): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [HomeView],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(HomeView);
    const site: SiteContent = { ...content, profile, entries };
    fixture.componentRef.setInput('content', site);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('hides stats, certifications, projects and the ATT&CK strip without entries', async () => {
    const el = await render([]);
    expect(el.querySelector('app-stats ul')).toBeNull();
    expect(el.querySelector('#certificaciones')).toBeNull();
    expect(el.querySelector('#proyectos')).toBeNull();
    expect(el.querySelector('#attack-title')).toBeNull();
    expect(el.querySelector('#sobre-mi')).not.toBeNull();
    expect(el.querySelector('#skills')).not.toBeNull();
    expect(el.querySelector('#contacto')).not.toBeNull();
  });

  it('renders the timeline only when the profile defines it', async () => {
    const withTimeline = await render([]);
    expect(withTimeline.querySelectorAll('#sobre-mi ol li').length).toBe(
      content.profile.timeline?.length,
    );
    TestBed.resetTestingModule();
    const rest = { ...content.profile, timeline: undefined };
    const without = await render([], rest);
    expect(without.querySelector('#sobre-mi ol')).toBeNull();
  });

  it('shows computed stats, sections and linked skills when entries exist', async () => {
    const tag = content.profile.skills[0].tags[0];
    const el = await render([
      entry({ id: 'c-one', type: 'cert', preview: { image: 'certs/c-one.png' } }),
      entry({ id: 'l-one', type: 'lab', tags: [tag], mitre: ['T1558.003', 'T1046'] }),
      entry({ id: 'p-one', type: 'project', category: 'dev' }),
    ]);
    const stats = [...el.querySelectorAll('app-stats li')].map((li) => li.textContent?.trim());
    expect(stats.length).toBe(4);
    expect(el.querySelector('#certificaciones')).not.toBeNull();
    expect(el.querySelector('#proyectos')).not.toBeNull();
    expect(el.querySelector('#attack-title')).not.toBeNull();
    expect(el.querySelectorAll('#skills a[href*="tag="]').length).toBe(1);
  });

  it('renders skill chips as plain text when there is no project grid', async () => {
    const tag = content.profile.skills[0].tags[0];
    const el = await render([
      entry({ id: 'c-one', type: 'cert', tags: [tag], preview: { image: 'certs/c-one.png' } }),
    ]);
    expect(el.querySelector('#proyectos')).toBeNull();
    expect(el.querySelectorAll('#skills a').length).toBe(0);
    expect(el.querySelector('#skills')?.textContent).toContain(tag);
  });
});
