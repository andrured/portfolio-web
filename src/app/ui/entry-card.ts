import { NgOptimizedImage } from '@angular/common';
import {
  Component,
  ElementRef,
  LOCALE_ID,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import type { Entry } from '../../content/entries.schema';
import { Badge } from './badge';
import { ExternalLink } from './external-link';
import { MitreChip } from './mitre-chip';
import { Tag } from './tag';

type LinkKey = 'demo' | 'repo' | 'docs' | 'verify';

/** Orden de prioridad para la acción principal y para la fila de acciones. */
const LINK_ORDER: readonly LinkKey[] = ['demo', 'repo', 'docs', 'verify'];

const LINK_LABELS: Record<LinkKey, string> = {
  demo: $localize`:@@ui.entry.link.demo:Demo`,
  repo: $localize`:@@ui.entry.link.repo:Código`,
  docs: $localize`:@@ui.entry.link.docs:Docs`,
  verify: $localize`:@@ui.entry.link.verify:Verificar`,
};

const MAX_TAGS = 4;

@Component({
  selector: 'app-entry-card',
  imports: [NgOptimizedImage, Badge, Tag, MitreChip, ExternalLink],
  templateUrl: './entry-card.html',
  styleUrl: './entry-card.css',
  host: {
    '[class]': 'hostClasses()',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerenter)': 'startPreview()',
    '(pointerleave)': 'stopPreview()',
    '(focusin)': 'startPreview()',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class EntryCard {
  readonly entry = input.required<Entry>();
  /** Si no se indica, usa `entry.featured`. */
  readonly featured = input<boolean>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('preview');
  private readonly lang = inject(LOCALE_ID).startsWith('en') ? 'en' : 'es';

  protected readonly videoPlaying = signal(false);

  protected readonly isFeatured = computed(() => this.featured() ?? this.entry().featured);
  protected readonly title = computed(() => this.entry().title[this.lang]);
  protected readonly summary = computed(() => this.entry().summary[this.lang]);
  protected readonly titleId = computed(() => `entry-${this.entry().id}-title`);
  protected readonly imageSrc = computed(() => this.entry().preview.image);
  protected readonly videoSrc = computed(() => this.entry().preview.video);
  protected readonly isCert = computed(() => this.entry().type === 'cert');
  protected readonly isSecurity = computed(() => this.entry().category === 'security');

  protected readonly categoryLabel = computed(() =>
    this.isSecurity()
      ? $localize`:@@ui.entry.category.security:Seguridad`
      : $localize`:@@ui.entry.category.dev:Desarrollo`,
  );

  protected readonly dateLabel = computed(() =>
    new Intl.DateTimeFormat(this.lang, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
      new Date(`${this.entry().date}-01T00:00:00Z`),
    ),
  );

  /** Enlaces existentes, en orden de prioridad. */
  protected readonly actions = computed(() => {
    const links = this.entry().links;
    return LINK_ORDER.flatMap((key) => {
      const href = links[key];
      return href ? [{ key, href, label: LINK_LABELS[key] }] : [];
    });
  });

  /** Acción principal: demo > repo > docs > verify. */
  protected readonly primary = computed(() => this.actions()[0]);

  /** Puntos clave: solo en tarjetas destacadas. */
  protected readonly highlights = computed(() =>
    this.isFeatured() ? (this.entry().highlights?.[this.lang] ?? []) : [],
  );

  protected readonly visibleTags = computed(() => this.entry().tags.slice(0, MAX_TAGS));
  protected readonly extraTags = computed(() => Math.max(0, this.entry().tags.length - MAX_TAGS));
  protected readonly mitre = computed(() => this.entry().mitre ?? []);

  protected readonly hostClasses = computed(
    () => `block h-full ${this.isFeatured() ? 'md:col-span-2' : ''}`,
  );
  protected readonly articleClasses = computed(
    () =>
      `group/card relative flex h-full flex-col gap-4 rounded-lg border border-line bg-surface-1 p-4 hover:border-line-strong focus-within:border-line-strong motion-safe:transition-[color,background-color,border-color] motion-safe:duration-150 motion-safe:ease-out ${
        this.isFeatured() ? 'md:grid md:grid-cols-12 md:gap-6' : ''
      }`,
  );
  protected readonly mediaClasses = computed(
    () =>
      `relative aspect-16/10 w-full shrink-0 overflow-hidden rounded-md border border-line bg-surface-2 ${
        this.isFeatured() ? 'md:col-span-5 md:aspect-auto md:min-h-48' : ''
      }`,
  );
  protected readonly contentClasses = computed(
    () => `flex min-w-0 flex-1 flex-col gap-3 ${this.isFeatured() ? 'md:col-span-7' : ''}`,
  );
  protected readonly imageClasses = computed(
    () => `size-full ${this.isCert() ? 'object-contain p-6' : 'object-cover'}`,
  );

  protected onPointerMove(event: PointerEvent): void {
    const rect = this.host.getBoundingClientRect();
    this.host.style.setProperty('--x', `${event.clientX - rect.left}px`);
    this.host.style.setProperty('--y', `${event.clientY - rect.top}px`);
  }

  protected startPreview(): void {
    const video = this.video()?.nativeElement;
    if (!video || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    video.play().catch(() => this.videoPlaying.set(false));
  }

  protected stopPreview(): void {
    const video = this.video()?.nativeElement;
    if (!video) return;
    video.pause();
    video.currentTime = 0;
    this.videoPlaying.set(false);
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node) || !this.host.contains(event.relatedTarget)) {
      this.stopPreview();
    }
  }
}
