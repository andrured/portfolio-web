import { Service, signal } from '@angular/core';
import { content } from '../../content/generated/content';
import type { SiteContent } from '../../content/site-content';

/**
 * Contenido validado en build (`profile.yaml` + `entries.yaml`). Es el único punto de la app que toca
 * el módulo generado; las secciones reciben los datos por `input()` desde un contenedor.
 */
@Service()
export class ContentService {
  private readonly state = signal<SiteContent>(content);

  readonly site = this.state.asReadonly();
}
