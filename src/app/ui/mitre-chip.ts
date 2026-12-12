import { DOCUMENT } from '@angular/common';
import {
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
  type ElementRef,
} from '@angular/core';
import { mitreName } from '../core/mitre-catalog';

const VIEWPORT_MARGIN = 8;

/**
 * Chip mono con el ID de una técnica ATT&CK. Si el ID está en el catálogo muestra un tooltip
 * (hover y foco de teclado) y el nombre forma parte del nombre accesible. Esc lo descarta (WCAG 1.4.13).
 * Al abrirse se mide y se desplaza para no salir nunca del viewport (ni en horizontal ni por arriba).
 */
@Component({
  selector: 'app-mitre-chip',
  template: `
    <span
      class="inline-flex items-center rounded-sm border border-line px-1.5 py-0.5 font-mono text-meta text-fg-muted"
      [class.cursor-help]="name()"
      [attr.tabindex]="name() ? 0 : null"
      [attr.role]="name() ? 'img' : null"
      [attr.aria-label]="label()"
      >{{ techniqueId() }}</span
    >
    @if (name(); as technique) {
      <span
        #tip
        aria-hidden="true"
        class="pointer-events-none absolute z-10 w-max max-w-[min(16rem,calc(100vw-2rem))] rounded-sm border border-line-strong bg-surface-3 px-2 py-1 text-secondary text-fg"
        [class]="tipState()"
        [style.left.px]="shift()"
        >{{ technique }}</span
      >
    }
  `,
  host: {
    class: 'relative inline-flex',
    '(mouseenter)': 'show()',
    '(focusin)': 'show()',
    '(mouseleave)': 'hide()',
    '(focusout)': 'hide()',
    '(keydown.escape)': 'hide()',
  },
})
export class MitreChip {
  /** ID de técnica: `T1234` o `T1234.001`. */
  readonly techniqueId = input.required<string>();

  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly tip = viewChild<ElementRef<HTMLElement>>('tip');

  protected readonly open = signal(false);
  /** El tooltip permanece invisible hasta medirlo, para evitar un parpadeo en la posición equivocada. */
  protected readonly placed = signal(false);
  protected readonly shift = signal(0);
  protected readonly below = signal(false);

  protected readonly name = computed(() => mitreName(this.techniqueId()));
  protected readonly label = computed(() => {
    const id = this.techniqueId();
    const name = this.name();
    return name ? $localize`:@@ui.mitre.label:Técnica ATT&CK ${id}:id: — ${name}:name:` : null;
  });

  protected readonly tipState = computed(() =>
    [
      this.open() ? '' : 'hidden',
      this.placed() ? '' : 'invisible',
      this.below() ? 'top-full mt-1.5' : 'bottom-full mb-1.5',
    ].join(' '),
  );

  protected show(): void {
    if (!this.name() || this.open()) return;
    this.shift.set(0);
    this.below.set(false);
    this.placed.set(false);
    this.open.set(true);
    afterNextRender(() => this.place(), { injector: this.injector });
  }

  protected hide(): void {
    this.open.set(false);
    this.placed.set(false);
  }

  /** Corrige la posición horizontal y vertical para que el tooltip quede dentro del viewport. */
  private place(): void {
    const tip = this.tip()?.nativeElement;
    const view = this.document.documentElement;
    if (!tip || !this.open()) return;
    const rect = tip.getBoundingClientRect();
    let dx = 0;
    if (rect.right > view.clientWidth - VIEWPORT_MARGIN) {
      dx = view.clientWidth - VIEWPORT_MARGIN - rect.right;
    }
    if (rect.left + dx < VIEWPORT_MARGIN) dx = VIEWPORT_MARGIN - rect.left;
    this.shift.set(Math.round(dx));
    this.below.set(rect.top < VIEWPORT_MARGIN);
    this.placed.set(true);
  }
}
