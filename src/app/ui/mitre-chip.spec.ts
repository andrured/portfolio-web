import { TestBed } from '@angular/core/testing';
import { MitreChip } from './mitre-chip';

function render(id: string): HTMLElement {
  const fixture = TestBed.createComponent(MitreChip);
  fixture.componentRef.setInput('techniqueId', id);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('MitreChip', () => {
  it('shows a tooltip and includes the technique name in the accessible name', () => {
    const el = render('T1558.003');
    const chip = el.querySelector('[tabindex="0"]');
    expect(chip?.textContent).toContain('T1558.003');
    expect(chip?.getAttribute('aria-label')).toContain('Kerberoasting');
    expect(el.textContent).toContain('Kerberoasting');
  });

  it('renders the id without tooltip, focus stop or label when unknown', () => {
    const el = render('T9999.999');
    expect(el.textContent?.trim()).toBe('T9999.999');
    expect(el.querySelector('[tabindex]')).toBeNull();
    expect(el.querySelector('[aria-label]')).toBeNull();
    expect(el.querySelector('[aria-hidden="true"]')).toBeNull();
  });
});
