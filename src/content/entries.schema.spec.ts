import { entrySchema } from './entries.schema';

const BASE = {
  id: 'fixture-showcase-schema',
  type: 'project',
  category: 'dev',
  featured: true,
  date: '2026-01',
  title: { es: 'T', en: 'T' },
  summary: { es: 'S', en: 'S' },
  preview: { image: 'previews/fixture-showcase-schema.avif' },
  links: { repo: 'https://example.com/repo' },
  tags: [],
};

describe('entrySchema.highlights', () => {
  it('is optional', () => {
    expect(entrySchema.safeParse(BASE).success).toBe(true);
  });

  it('accepts 1 to 3 matching bullets per locale', () => {
    const highlights = { es: ['a', 'b', 'c'], en: ['a', 'b', 'c'] };
    expect(entrySchema.safeParse({ ...BASE, highlights }).success).toBe(true);
  });

  it.each([
    ['es and en differ in length', { es: ['a', 'b'], en: ['a'] }],
    ['more than 3 bullets', { es: ['a', 'b', 'c', 'd'], en: ['a', 'b', 'c', 'd'] }],
    ['empty list', { es: [], en: [] }],
    ['a bullet over 120 chars', { es: ['x'.repeat(121)], en: ['x'] }],
  ])('rejects %s', (_name, highlights) => {
    expect(entrySchema.safeParse({ ...BASE, highlights }).success).toBe(false);
  });
});

describe('entrySchema.issuer', () => {
  const CERT = {
    ...BASE,
    type: 'cert',
    category: 'security',
    preview: { image: 'certs/fixture-showcase-schema.png' },
    links: { verify: 'https://example.com/verify' },
  };

  it('rejects a certification without issuer', () => {
    const result = entrySchema.safeParse(CERT);
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toContain('issuer');
  });

  it('accepts a certification with issuer', () => {
    expect(entrySchema.safeParse({ ...CERT, issuer: 'CyberWarFare Labs' }).success).toBe(true);
  });

  it('accepts a non-certification without issuer', () => {
    expect(entrySchema.safeParse(BASE).success).toBe(true);
  });

  it('rejects an issuer over 60 characters', () => {
    expect(entrySchema.safeParse({ ...CERT, issuer: 'x'.repeat(61) }).success).toBe(false);
  });
});
