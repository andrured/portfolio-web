import { Component, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

const BASE =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-secondary font-medium whitespace-nowrap cursor-pointer select-none motion-safe:transition-colors motion-safe:duration-150 motion-safe:ease-out disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:pointer-events-none';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg hover:bg-accent/90',
  secondary: 'border border-line-strong text-fg hover:bg-surface-2',
  ghost: 'text-fg-muted hover:bg-surface-2 hover:text-fg',
};

/** Clases de un botón; las comparte `ExternalLink` en su variante `button`. */
export function buttonClasses(variant: ButtonVariant): string {
  return `${BASE} ${VARIANTS[variant]}`;
}

/** Uso: `<button appButton variant="secondary">` o `<a appButton href="…">`. */
@Component({
  // Componente de atributo sobre elementos nativos (button/a): la regla exige selector de elemento.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[appButton], a[appButton]',
  template: '<ng-content />',
  host: { '[class]': 'classes()' },
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  protected readonly classes = computed(() => buttonClasses(this.variant()));
}
