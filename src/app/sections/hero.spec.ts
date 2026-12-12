import { TestBed } from '@angular/core/testing';
import { content } from '../../content/generated/content';
import { Hero } from './hero';

describe('Hero copy email timer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  });

  afterEach(() => vi.useRealTimers());

  function create() {
    const fixture = TestBed.createComponent(Hero);
    fixture.componentRef.setInput('profile', content.profile);
    fixture.componentRef.setInput('certs', []);
    fixture.componentRef.setInput('builtAt', '2026-01-01T00:00:00Z');
    fixture.componentRef.setInput('photoVariants', [
      'img/a-176.avif',
      'img/a-352.avif',
      'img/a-176.webp',
      'img/a-352.webp',
    ]);
    fixture.detectChanges();
    return fixture;
  }

  it('restarts the reset timer on repeated copies and clears it on destroy', async () => {
    const fixture = create();
    const hero = fixture.componentInstance as unknown as {
      copyEmail(): Promise<void>;
      copied(): boolean;
    };
    const clear = vi.spyOn(window, 'clearTimeout');

    await hero.copyEmail();
    vi.advanceTimersByTime(2000);
    await hero.copyEmail();
    vi.advanceTimersByTime(2000);
    expect(hero.copied()).toBe(true); // el primer timer se canceló
    vi.advanceTimersByTime(600);
    expect(hero.copied()).toBe(false);

    await hero.copyEmail();
    clear.mockClear();
    fixture.destroy();
    expect(clear).toHaveBeenCalledTimes(1);
  });
});
