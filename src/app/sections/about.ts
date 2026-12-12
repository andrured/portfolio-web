import { Component, computed, input } from '@angular/core';
import type { Profile, TimelineItem } from '../../content/profile.schema';
import { formatPeriod } from '../core/format-period';
import { injectLang } from '../core/locale';
import { SectionHeader } from '../ui/section-header';

const KINDS: Readonly<Record<TimelineItem['kind'], string>> = {
  education: $localize`:@@home.about.kind.education:Formación`,
  work: $localize`:@@home.about.kind.work:Trabajo`,
  cert: $localize`:@@home.about.kind.cert:Certificación`,
};

/** Sobre mí: la bio de `profile.yaml` y, solo si el perfil la define, una línea de tiempo. */
@Component({
  selector: 'app-about',
  imports: [SectionHeader],
  template: `
    <section id="sobre-mi" class="scroll-mt-24" aria-labelledby="about-title">
      <app-section-header
        [index]="index()"
        [label]="label"
        [heading]="heading"
        [lead]="lead"
        headingId="about-title"
      />
      <div class="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-6">
        <div
          class="grid gap-4 text-body text-fg-muted"
          [class]="timeline().length ? 'lg:col-span-7' : 'md:grid-cols-3 lg:col-span-12 md:gap-6'"
        >
          @for (paragraph of bio(); track $index) {
            <p [class]="timeline().length ? 'max-w-prose' : ''">{{ paragraph }}</p>
          }
        </div>
        @if (timeline().length) {
          <ol class="flex flex-col gap-4 border-l border-line pl-4 lg:col-span-5">
            @for (item of timeline(); track item.key) {
              <li class="relative">
                <span
                  class="absolute top-1.5 -left-[21px] size-2 rounded-full bg-line-strong"
                  aria-hidden="true"
                ></span>
                <p class="meta">
                  <time [attr.datetime]="item.datetime">{{ item.date }}</time>
                  <span aria-hidden="true"> · </span>
                  <span>{{ item.kind }}</span>
                </p>
                <p class="mt-1 text-body text-fg">{{ item.label }}</p>
              </li>
            }
          </ol>
        }
      </div>
    </section>
  `,
  host: { class: 'block' },
})
export class About {
  readonly profile = input.required<Profile>();
  readonly index = input.required<string>();

  private readonly lang = injectLang();

  protected readonly label = $localize`:@@home.about.label:Sobre mí`;
  protected readonly heading = $localize`:@@home.about.heading:Sobre mí`;
  protected readonly lead = $localize`:@@home.about.lead:Formación, enfoque y lo que busco.`;

  protected readonly bio = computed(() => this.profile().bio[this.lang]);

  protected readonly timeline = computed(() =>
    (this.profile().timeline ?? []).map((item) => ({
      key: `${item.date}-${item.kind}-${item.label.es}`,
      datetime: item.date,
      date: formatPeriod(item.date, item.end, this.lang),
      kind: KINDS[item.kind],
      label: item.label[this.lang],
    })),
  );
}
