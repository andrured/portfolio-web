import type { Lang } from './locale';

/** Meses abreviados fijos: no dependen de la versión de ICU, así SSR y navegador dan el mismo texto. */
const MONTHS: Readonly<Record<Lang, readonly string[]>> = {
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

const DASH = '–';

interface Point {
  year: string;
  /** 0-11, o `null` si solo hay año. */
  month: number | null;
}

function parse(value: string): Point {
  const [year, month] = value.split('-');
  return { year, month: month === undefined ? null : Number(month) - 1 };
}

function single(point: Point, lang: Lang): string {
  return point.month === null ? point.year : `${MONTHS[lang][point.month]} ${point.year}`;
}

/**
 * Formatea `YYYY` / `YYYY-MM` y rangos opcionales:
 * `2022`, `oct 2025`, `feb–jun 2024`, `2025–2026`, `feb 2024–jun 2025`.
 */
export function formatPeriod(date: string, end: string | undefined, lang: Lang): string {
  const from = parse(date);
  if (end === undefined || end === date) return single(from, lang);
  const to = parse(end);
  if (from.month !== null && to.month !== null && from.year === to.year) {
    return `${MONTHS[lang][from.month]}${DASH}${MONTHS[lang][to.month]} ${to.year}`;
  }
  if (from.month === null && to.month === null) return `${from.year}${DASH}${to.year}`;
  return `${single(from, lang)}${DASH}${single(to, lang)}`;
}
