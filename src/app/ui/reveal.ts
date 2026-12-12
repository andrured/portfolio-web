import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';

const STAGGER_MS = 40;
const MAX_STEPS = 4;
/** Se revela antes de entrar en pantalla, para que nunca se vea el hueco. */
const REACH_PX = 200;
/** Tope absoluto: pasado este tiempo todo se muestra, haya scroll o no. */
const FALLBACK_MS = 4000;

/**
 * Entrada al hacer scroll: una sola vez, desplazamiento de 8 px y stagger de 40 ms por paso (ver
 * `[data-reveal]` en styles.css). Sin JS, con `prefers-reduced-motion` o si el elemento ya está en
 * pantalla al cargar, el contenido se ve de inmediato: nunca queda oculto.
 */
@Directive({
  selector: '[appReveal]',
  host: {
    '[attr.data-reveal]': 'state()',
    '[style.transition-delay.ms]': 'delay()',
  },
})
export class Reveal {
  /** Posición en un grupo de hermanos, para el stagger. */
  readonly revealStep = input(0);

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly state = signal<'pending' | 'in' | null>(null);
  protected readonly delay = computed(() =>
    this.state() === null ? null : Math.min(this.revealStep(), MAX_STEPS) * STAGGER_MS,
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const win = this.el.ownerDocument.defaultView;
      if (
        !win ||
        typeof win.IntersectionObserver === 'undefined' ||
        win.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        this.el.getBoundingClientRect().top < win.innerHeight
      ) {
        return;
      }
      this.state.set('pending');

      let debounce: number | undefined;

      const cleanup = () => {
        observer.disconnect();
        win.removeEventListener('scroll', onScroll);
        win.removeEventListener('resize', onScroll);
        win.clearTimeout(debounce);
        win.clearTimeout(fallback);
      };
      const reveal = () => {
        this.state.set('in');
        cleanup();
      };
      // Visible, o ya rebasado por un scroll rápido (por encima del viewport): se revela.
      const check = () => {
        if (this.el.getBoundingClientRect().top < win.innerHeight + REACH_PX) reveal();
      };
      const onScroll = () => {
        win.clearTimeout(debounce);
        debounce = win.setTimeout(check, 120);
      };

      const observer = new win.IntersectionObserver(check, {
        rootMargin: `0px 0px ${REACH_PX}px 0px`,
        threshold: 0,
      });
      observer.observe(this.el);
      win.addEventListener('scroll', onScroll, { passive: true });
      win.addEventListener('resize', onScroll, { passive: true });
      // Red de seguridad: el contenido nunca se queda oculto (capturas, scroll programático…).
      const fallback = win.setTimeout(reveal, FALLBACK_MS);
      destroyRef.onDestroy(cleanup);
    });
  }
}
