import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Entry } from '../../content/entries.schema';
import type { Profile } from '../../content/profile.schema';
import { linkableTags, tacticCoverage, tagEvidence, uniqueTechniques } from '../core/home-data';
import { injectLang, isPlaceholder } from '../core/locale';
import { Reveal } from '../ui/reveal';
import { SectionHeader } from '../ui/section-header';
import { Tag } from '../ui/tag';

/** Intensidad de la celda de la franja ATT&CK según técnicas cubiertas (solo `accent`, con alfa). */
function heat(count: number): string {
  if (count === 0) return 'border-line bg-surface-1 text-fg-subtle';
  if (count === 1) return 'border-line-strong bg-accent/10 text-fg';
  if (count === 2) return 'border-line-strong bg-accent/20 text-fg';
  return 'border-accent/50 bg-accent/30 text-fg';
}

/** Skills por grupo con su evidencia (entradas que usan cada tag) y franja de cobertura ATT&CK. */
@Component({
  selector: 'app-skills',
  imports: [NgTemplateOutlet, RouterLink, SectionHeader, Tag, Reveal],
  template: `
    <section id="skills" class="scroll-mt-24" aria-labelledby="skills-title">
      <app-section-header
        [index]="index()"
        [label]="label"
        [heading]="heading"
        [lead]="lead"
        headingId="skills-title"
      />

      <div class="mt-8 grid gap-4 md:grid-cols-2 md:gap-6">
        @for (group of groups(); track group.id; let i = $index) {
          <section
            class="rounded-lg border border-line bg-surface-1 p-4"
            appReveal
            [revealStep]="i"
            [attr.aria-labelledby]="'skills-' + group.id"
          >
            <h3 class="text-h3 font-medium text-fg" [id]="'skills-' + group.id">
              {{ group.label }}
            </h3>
            <ul class="mt-4 flex flex-wrap gap-2">
              @for (skill of group.skills; track skill.tag) {
                <li>
                  @if (skill.linked) {
                    <a
                      class="group block rounded-sm"
                      routerLink="."
                      [queryParams]="{ tag: skill.tag, f: null }"
                      queryParamsHandling="merge"
                      fragment="proyectos"
                    >
                      <app-tag
                        class="gap-1.5 motion-safe:transition-[color,border-color] motion-safe:duration-150 group-hover:border-line-strong group-hover:text-fg"
                      >
                        <ng-container *ngTemplateOutlet="chip; context: { $implicit: skill }" />
                      </app-tag>
                    </a>
                  } @else {
                    <app-tag class="gap-1.5">
                      <ng-container *ngTemplateOutlet="chip; context: { $implicit: skill }" />
                    </app-tag>
                  }
                  <ng-template #chip let-skill>
                    <span>{{ skill.tag }}</span>
                    @if (skill.count > 0) {
                      <span class="tabular-nums text-fg" aria-hidden="true">{{ skill.count }}</span>
                      <span class="sr-only" i18n="@@home.skills.evidence">{skill.count, plural,
                        =1 {(1 entrada)}
                        other {({{ skill.count }} entradas)}
                      }</span>
                    }
                  </ng-template>
                </li>
              }
            </ul>
          </section>
        }
      </div>

      @if (hasCoverage()) {
        <section
          class="mt-8 rounded-lg border border-line bg-surface-1 p-4 md:mt-10"
          appReveal
          aria-labelledby="attack-title"
        >
          <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 id="attack-title" class="text-h3 font-medium text-fg" i18n="@@home.attack.title">
              Cobertura ATT&amp;CK
            </h3>
            <p class="meta">
              <span i18n="@@home.attack.techniques">{techniqueCount(), plural,
                =1 {1 técnica}
                other {{{ techniqueCount() }} técnicas}
              }</span>
              <span aria-hidden="true"> · </span>
              <span i18n="@@home.attack.tactics">{coveredTactics(), plural,
                =1 {1 táctica}
                other {{{ coveredTactics() }} tácticas}
              }</span>
            </p>
          </div>
          <ul class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            @for (tactic of coverage(); track tactic.id) {
              <li
                class="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-secondary"
                [class]="tactic.heat"
              >
                <span class="min-w-0">{{ tactic.name }}</span>
                <span class="font-mono text-meta tabular-nums" aria-hidden="true">{{
                  tactic.count
                }}</span>
                <span class="sr-only" i18n="@@home.attack.cell">{tactic.count, plural,
                  =0 {sin técnicas}
                  =1 {1 técnica}
                  other {{{ tactic.count }} técnicas}
                }</span>
              </li>
            }
          </ul>
        </section>
      }
    </section>
  `,
  host: { class: 'block' },
})
export class Skills {
  readonly profile = input.required<Profile>();
  readonly entries = input.required<readonly Entry[]>();
  readonly index = input.required<string>();

  private readonly lang = injectLang();

  protected readonly label = $localize`:@@home.skills.label:Skills`;
  protected readonly heading = $localize`:@@home.skills.heading:Skills y evidencia`;
  protected readonly lead = $localize`:@@home.skills.lead:Cada skill muestra cuántas entradas lo evidencian y enlaza a ellas.`;

  private readonly evidence = computed(() => tagEvidence(this.entries()));
  private readonly linkable = computed(() => linkableTags(this.entries()));

  protected readonly groups = computed(() =>
    this.profile().skills.map((group) => ({
      id: group.id,
      label: group.label[this.lang],
      skills: group.tags
        .filter((tag) => !isPlaceholder(tag))
        .map((tag) => ({
          tag,
          count: this.evidence().get(tag) ?? 0,
          linked: this.linkable().has(tag),
        })),
    })),
  );

  protected readonly techniqueCount = computed(() => uniqueTechniques(this.entries()).length);

  protected readonly coverage = computed(() =>
    tacticCoverage(this.entries()).map((tactic) => ({ ...tactic, heat: heat(tactic.count) })),
  );
  protected readonly coveredTactics = computed(
    () => this.coverage().filter((tactic) => tactic.count > 0).length,
  );
  /** Sin técnicas mapeadas a una táctica no hay franja que mostrar. */
  protected readonly hasCoverage = computed(() => this.coveredTactics() > 0);
}
