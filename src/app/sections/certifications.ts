import { Component, computed, input } from '@angular/core';
import type { Entry } from '../../content/entries.schema';
import { CertCard } from '../ui/cert-card';
import { Reveal } from '../ui/reveal';
import { SectionHeader } from '../ui/section-header';

/** Certificaciones (entradas `type: cert`), de la más reciente a la más antigua. */
@Component({
  selector: 'app-certifications',
  imports: [CertCard, SectionHeader, Reveal],
  template: `
    <section id="certificaciones" class="scroll-mt-24" aria-labelledby="certs-title">
      <app-section-header
        [index]="index()"
        [label]="label"
        [heading]="heading"
        [lead]="lead"
        headingId="certs-title"
      />
      <ul class="mt-8 grid gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
        @for (cert of sorted(); track cert.id; let i = $index) {
          <li appReveal [revealStep]="i">
            @if (mediaPlaceholder()) {
              <app-cert-card [entry]="cert">
                <div appCertMedia class="size-full bg-surface-3"></div>
              </app-cert-card>
            } @else {
              <app-cert-card [entry]="cert" />
            }
          </li>
        }
      </ul>
    </section>
  `,
  host: { class: 'block' },
})
export class Certifications {
  readonly certs = input.required<readonly Entry[]>();
  readonly index = input.required<string>();
  /** Solo QA (`/dev/home`): placeholder CSS en lugar de la imagen del badge. */
  readonly mediaPlaceholder = input(false);

  protected readonly label = $localize`:@@home.certs.label:Certificaciones`;
  protected readonly heading = $localize`:@@home.certs.heading:Certificaciones`;
  protected readonly lead = $localize`:@@home.certs.lead:Credenciales verificables y qué demostré en cada una.`;

  protected readonly sorted = computed(() =>
    [...this.certs()].sort((a, b) => b.date.localeCompare(a.date)),
  );
}
