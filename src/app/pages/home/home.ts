import { Component, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ContentService } from '../../core/content';
import { injectLang } from '../../core/locale';
import { HomeView } from '../../sections/home-view';

/** Home real: contenido validado en build; título y descripción salen del perfil, según el idioma. */
@Component({
  selector: 'app-home',
  imports: [HomeView],
  template: '<app-home-view [content]="site()" />',
})
export class Home {
  protected readonly site = inject(ContentService).site;

  constructor() {
    const lang = injectLang();
    const { profile } = this.site();
    const title = `${profile.name} · ${profile.role[lang]}`;
    const description = profile.pitch[lang];
    inject(Title).setTitle(title);
    const meta = inject(Meta);
    meta.updateTag({ name: 'description', content: description });
    meta.updateTag({ property: 'og:title', content: title });
    meta.updateTag({ property: 'og:description', content: description });
    meta.updateTag({ property: 'og:type', content: 'website' });
  }
}
