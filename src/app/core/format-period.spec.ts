import { formatPeriod } from './format-period';

describe('formatPeriod', () => {
  it('formats years and single months per locale', () => {
    expect(formatPeriod('2022', undefined, 'es')).toBe('2022');
    expect(formatPeriod('2025-10', undefined, 'es')).toBe('oct 2025');
    expect(formatPeriod('2025-10', undefined, 'en')).toBe('Oct 2025');
  });

  it('formats ranges', () => {
    expect(formatPeriod('2024-02', '2024-06', 'es')).toBe('feb–jun 2024');
    expect(formatPeriod('2024-02', '2024-06', 'en')).toBe('Feb–Jun 2024');
    expect(formatPeriod('2025', '2026', 'es')).toBe('2025–2026');
    expect(formatPeriod('2024-11', '2025-03', 'en')).toBe('Nov 2024–Mar 2025');
  });

  it('treats an end equal to the start as a single point', () => {
    expect(formatPeriod('2026-03', '2026-03', 'en')).toBe('Mar 2026');
  });
});
