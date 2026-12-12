import type { Entry } from '../../content/entries.schema';
import {
  DEFAULT_QUERY,
  computeMetrics,
  filterCounts,
  filterEntries,
  knownTags,
  latestLab,
  parseProjectQuery,
  tacticCoverage,
  tagEvidence,
  hasProjectGrid,
  linkableTags,
  uniqueTechniques,
} from './home-data';

function entry(partial: Partial<Entry> & Pick<Entry, 'id' | 'type'>): Entry {
  return {
    category: 'security',
    featured: false,
    date: '2026-01',
    title: { es: partial.id, en: partial.id },
    summary: { es: 's', en: 's' },
    preview: { image: `previews/${partial.id}.avif` },
    links: { docs: 'https://example.com/x' },
    tags: [],
    ...partial,
  };
}

const ENTRIES: Entry[] = [
  entry({
    id: 'cert-a',
    type: 'cert',
    date: '2025-06',
    tags: ['Active Directory'],
    mitre: ['T1558.003'],
  }),
  entry({
    id: 'lab-old',
    type: 'lab',
    date: '2025-09',
    tags: ['Kerberos', 'Active Directory'],
    mitre: ['T1558.003', 'T1021.002'],
  }),
  entry({ id: 'lab-new', type: 'lab', date: '2026-04', tags: ['Kerberos'], mitre: ['T1046'] }),
  entry({ id: 'proj-dev', type: 'project', category: 'dev', date: '2026-02', tags: ['Angular'] }),
  entry({ id: 'proj-sec', type: 'project', date: '2026-03', tags: ['Semgrep', 'Angular'] }),
  entry({ id: 'wu', type: 'writeup', date: '2025-12', tags: ['Kerberos'], mitre: ['T1110.003'] }),
];

const params = (query: Record<string, string>) => ({
  get: (name: string) => query[name] ?? null,
});

describe('computeMetrics', () => {
  it('counts each type and the union of unique techniques', () => {
    expect(computeMetrics(ENTRIES)).toEqual({ certs: 1, labs: 2, projects: 2, techniques: 4 });
  });

  it('is all zeros without entries', () => {
    expect(computeMetrics([])).toEqual({ certs: 0, labs: 0, projects: 0, techniques: 0 });
  });

  it('does not count a parent technique when a sub-technique is present in any entry', () => {
    const entries = [
      entry({ id: 'a', type: 'lab', mitre: ['T1059', 'T1059.001', 'T1046'] }),
      entry({ id: 'b', type: 'cert', mitre: ['T1021'] }),
      entry({ id: 'c', type: 'writeup', mitre: ['T1021.002', 'T1021.006'] }),
    ];
    expect(uniqueTechniques(entries).sort()).toEqual([
      'T1021.002',
      'T1021.006',
      'T1046',
      'T1059.001',
    ]);
    expect(computeMetrics(entries).techniques).toBe(4);
  });

  it('keeps a parent technique when no sub-technique of it is present', () => {
    expect(uniqueTechniques([entry({ id: 'a', type: 'lab', mitre: ['T1190', 'T1078'] })])).toEqual([
      'T1190',
      'T1078',
    ]);
  });
});

describe('tagEvidence', () => {
  it('counts the entries that include each exact tag', () => {
    const counts = tagEvidence(ENTRIES);
    expect(counts.get('Kerberos')).toBe(3);
    expect(counts.get('Active Directory')).toBe(2);
    expect(counts.get('Angular')).toBe(2);
    expect(counts.get('Semgrep')).toBe(1);
  });

  it('does not match tags that differ in case', () => {
    expect(tagEvidence(ENTRIES).get('kerberos')).toBeUndefined();
  });
});

describe('parseProjectQuery', () => {
  const tags = knownTags(ENTRIES);

  it('accepts every valid filter', () => {
    for (const f of ['dev', 'security', 'writeup', 'lab'] as const) {
      expect(parseProjectQuery(params({ f }), tags)).toEqual({ filter: f, tag: null });
    }
  });

  it('falls back to "all" with invalid or missing values', () => {
    expect(parseProjectQuery(params({}), tags)).toEqual(DEFAULT_QUERY);
    expect(parseProjectQuery(params({ f: 'nope' }), tags)).toEqual(DEFAULT_QUERY);
    expect(parseProjectQuery(params({ f: 'all' }), tags)).toEqual(DEFAULT_QUERY);
    expect(parseProjectQuery(params({ f: '<script>' }), tags)).toEqual(DEFAULT_QUERY);
  });

  it('reads a known tag and ignores an unknown one', () => {
    expect(parseProjectQuery(params({ tag: 'Kerberos' }), tags)).toEqual({
      filter: 'all',
      tag: 'Kerberos',
    });
    expect(parseProjectQuery(params({ f: 'lab', tag: 'Kerberos' }), tags)).toEqual({
      filter: 'lab',
      tag: 'Kerberos',
    });
    expect(parseProjectQuery(params({ tag: 'Nope' }), tags).tag).toBeNull();
  });
});

describe('filterEntries', () => {
  const ids = (query: Parameters<typeof filterEntries>[1]) =>
    filterEntries(ENTRIES, query).map((e) => e.id);

  it('excludes certifications and sorts newest first', () => {
    expect(ids(DEFAULT_QUERY)).toEqual(['lab-new', 'proj-sec', 'proj-dev', 'wu', 'lab-old']);
  });

  it('filters by category and by type', () => {
    expect(ids({ filter: 'dev', tag: null })).toEqual(['proj-dev']);
    expect(ids({ filter: 'writeup', tag: null })).toEqual(['wu']);
    expect(ids({ filter: 'lab', tag: null })).toEqual(['lab-new', 'lab-old']);
  });

  it('filters by tag including certifications, so counts match evidence', () => {
    expect(ids({ filter: 'all', tag: 'Active Directory' })).toEqual(['lab-old', 'cert-a']);
    expect(ids({ filter: 'lab', tag: 'Kerberos' })).toEqual(['lab-new', 'lab-old']);
  });

  it('reports counts per filter', () => {
    expect(filterCounts(ENTRIES, null)).toEqual({
      all: 5,
      dev: 1,
      security: 4,
      writeup: 1,
      lab: 2,
    });
  });
});

describe('latestLab and tacticCoverage', () => {
  it('picks the most recent lab, or nothing', () => {
    expect(latestLab(ENTRIES)?.id).toBe('lab-new');
    expect(latestLab([])).toBeUndefined();
  });

  it('maps techniques to tactics and ignores unknown ones', () => {
    const cov = Object.fromEntries(
      tacticCoverage([...ENTRIES, entry({ id: 'x', type: 'lab', mitre: ['T9999'] })]).map((t) => [
        t.id,
        t.count,
      ]),
    );
    expect(cov['credential-access']).toBe(2); // T1558.003 + T1110.003
    expect(cov['lateral-movement']).toBe(1);
    expect(cov['discovery']).toBe(1);
    expect(cov['impact']).toBe(0);
  });

  it('is all zeros without techniques', () => {
    expect(tacticCoverage([]).every((t) => t.count === 0)).toBe(true);
  });
});

describe('linkableTags', () => {
  const certOnly = [entry({ id: 'c', type: 'cert', tags: ['Kerberos'] })];

  it('is empty when there is no project grid, even with tagged certs', () => {
    expect(hasProjectGrid(certOnly)).toBe(false);
    expect(linkableTags(certOnly).size).toBe(0);
    expect(linkableTags([]).size).toBe(0);
  });

  it('includes every tag with results once the grid exists, certs included', () => {
    const entries = [...certOnly, entry({ id: 'p', type: 'project', tags: ['Angular'] })];
    const tags = linkableTags(entries);
    expect(hasProjectGrid(entries)).toBe(true);
    expect(tags.has('Angular')).toBe(true);
    expect(tags.has('Kerberos')).toBe(true);
    expect(tags.has('Nope')).toBe(false);
  });
});
