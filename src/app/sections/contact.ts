import { Component, computed, input } from '@angular/core';
import type { Profile } from '../../content/profile.schema';
import { isPlaceholder } from '../core/locale';
import { ExternalLink } from '../ui/external-link';
import { SectionHeader } from '../ui/section-header';

/** Contacto: email (mailto), GitHub y LinkedIn. Los valores pendientes (TODO) nunca se muestran. */
@Component({
  selector: 'app-contact',
  imports: [ExternalLink, SectionHeader],
  template: `
    <section id="contacto" class="scroll-mt-24" aria-labelledby="contact-title">
      <app-section-header
        [index]="index()"
        [label]="label"
        [heading]="heading"
        [lead]="lead"
        headingId="contact-title"
      />
      <ul class="mt-8 grid gap-4 md:grid-cols-3 md:gap-6">
        @if (email(); as address) {
          <li class="rounded-lg border border-line bg-surface-1 p-4">
            <p class="meta" i18n="@@home.contact.email">Email</p>
            <a
              class="mt-2 inline-block rounded-sm text-body text-fg underline-offset-4 break-all hover:underline"
              [href]="'mailto:' + address"
              >{{ address }}</a
            >
          </li>
        }
        @for (link of links(); track link.key) {
          <li class="rounded-lg border border-line bg-surface-1 p-4">
            <p class="meta">{{ link.label }}</p>
            <div class="mt-2 text-body">
              <app-external-link variant="title" [href]="link.href" [label]="link.handle" />
            </div>
          </li>
        }
      </ul>
    </section>
  `,
  host: { class: 'block' },
})
export class Contact {
  readonly profile = input.required<Profile>();
  readonly index = input.required<string>();

  protected readonly label = $localize`:@@home.contact.label:Contacto`;
  protected readonly heading = $localize`:@@home.contact.heading:Contacto`;
  protected readonly lead = $localize`:@@home.contact.lead:Escríbeme o revisa mi trabajo en GitHub y LinkedIn.`;

  protected readonly email = computed(() => {
    const email = this.profile().email;
    return isPlaceholder(email) ? null : email;
  });

  protected readonly links = computed(() => {
    const { github, linkedin } = this.profile().links;
    return [
      { key: 'github', label: 'GitHub', href: github },
      { key: 'linkedin', label: 'LinkedIn', href: linkedin },
    ]
      .filter((link) => !isPlaceholder(link.href))
      .map((link) => ({ ...link, handle: handleOf(link.href) }));
  });
}

/** Último segmento de la ruta (`github.com/<usuario>`), decodificado; si no hay, el host. */
function handleOf(href: string): string {
  try {
    const url = new URL(href);
    const last = url.pathname.split('/').filter(Boolean).pop();
    return last ? decodeURIComponent(last) : url.host;
  } catch {
    return href;
  }
}
