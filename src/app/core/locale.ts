import { LOCALE_ID, inject } from '@angular/core';

export type Lang = 'es' | 'en';

/** Idioma de la compilación actual (cada locale es un build distinto). */
export function injectLang(): Lang {
  return inject(LOCALE_ID).startsWith('en') ? 'en' : 'es';
}

/** Valor sin marcar como pendiente: `TODO` / `TODO: nota` son placeholders y la UI nunca los muestra. */
export function isPlaceholder(value: string | undefined): boolean {
  return value === undefined || /^TODO\b/.test(value);
}
