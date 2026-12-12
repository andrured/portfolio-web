import type { Entry } from '../../content/entries.schema';
import { MITRE_TACTICS, mitreTactics, type MitreTacticId } from './mitre-catalog';

/** Métricas del home. Siempre se calculan desde las entradas; nunca se escriben a mano. */
export interface HomeMetrics {
  certs: number;
  labs: number;
  projects: number;
  techniques: number;
}

/**
 * Técnicas ATT&CK únicas de todas las entradas. Una técnica padre (`T1059`) no cuenta si alguna
 * entrada ya evidencia una de sus subtécnicas (`T1059.001`): sería contar lo mismo dos veces.
 */
export function uniqueTechniques(entries: readonly Entry[]): string[] {
  const all = new Set(entries.flatMap((entry) => entry.mitre ?? []));
  const parentsWithSub = new Set(
    [...all].filter((id) => id.includes('.')).map((id) => id.split('.')[0]),
  );
  return [...all].filter((id) => !parentsWithSub.has(id));
}

export function computeMetrics(entries: readonly Entry[]): HomeMetrics {
  const count = (type: Entry['type']) => entries.filter((entry) => entry.type === type).length;
  return {
    certs: count('cert'),
    labs: count('lab'),
    projects: count('project'),
    techniques: uniqueTechniques(entries).length,
  };
}

/** Número de entradas que incluyen cada tag (texto exacto, como lo valida el contenido). */
export function tagEvidence(entries: readonly Entry[]): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    for (const tag of new Set(entry.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return counts;
}

/** Lab más reciente (por fecha) o `undefined` si no hay ninguno. */
export function latestLab(entries: readonly Entry[]): Entry | undefined {
  return entries
    .filter((entry) => entry.type === 'lab')
    .reduce<Entry | undefined>(
      (latest, entry) => (!latest || entry.date > latest.date ? entry : latest),
      undefined,
    );
}

export interface TacticCoverage {
  id: MitreTacticId;
  name: string;
  /** Técnicas únicas evidenciadas en esa táctica. */
  count: number;
}

/** Cobertura por táctica (todas las de la matriz, en orden). Técnicas sin mapeo no cuentan. */
export function tacticCoverage(entries: readonly Entry[]): TacticCoverage[] {
  const techniques = uniqueTechniques(entries);
  return MITRE_TACTICS.map(({ id, name }) => ({
    id,
    name,
    count: techniques.filter((technique) => mitreTactics(technique).includes(id)).length,
  }));
}

// --- Filtros del grid de proyectos (sincronizados con la URL: ?f=…&tag=…) ---

export const PROJECT_FILTERS = ['all', 'dev', 'security', 'writeup', 'lab'] as const;
export type ProjectFilter = (typeof PROJECT_FILTERS)[number];

export interface ProjectQuery {
  filter: ProjectFilter;
  /** Tag activo; `null` si no hay o si no existe en ninguna entrada. */
  tag: string | null;
}

export const DEFAULT_QUERY: ProjectQuery = { filter: 'all', tag: null };

interface ParamReader {
  get(name: string): string | null;
}

/** Lee `?f=` y `?tag=`. Un valor inválido o desconocido cae en "todo" / sin tag. */
export function parseProjectQuery(
  params: ParamReader,
  knownTags: ReadonlySet<string>,
): ProjectQuery {
  const rawFilter = params.get('f');
  const rawTag = params.get('tag');
  const filter = PROJECT_FILTERS.find((value) => value === rawFilter && value !== 'all') ?? 'all';
  const tag = rawTag !== null && knownTags.has(rawTag) ? rawTag : null;
  return { filter, tag };
}

/** Todos los tags que aparecen en alguna entrada. */
export function knownTags(entries: readonly Entry[]): Set<string> {
  return new Set(entries.flatMap((entry) => entry.tags));
}

function matchesFilter(entry: Entry, filter: ProjectFilter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'dev':
    case 'security':
      return entry.category === filter;
    case 'writeup':
    case 'lab':
      return entry.type === filter;
  }
}

/**
 * Entradas del grid, de la más reciente a la más antigua. Las certificaciones tienen su propia sección
 * y no entran en el grid, salvo al filtrar por tag, para que el contador de evidencia de cada skill
 * coincida con los resultados que ve la persona.
 */
export function filterEntries(entries: readonly Entry[], query: ProjectQuery): Entry[] {
  return entries
    .filter((entry) => (query.tag ? entry.tags.includes(query.tag) : entry.type !== 'cert'))
    .filter((entry) => matchesFilter(entry, query.filter))
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

/** Conteo por filtro (sobre el conjunto base del grid, respetando el tag activo). */
export function filterCounts(
  entries: readonly Entry[],
  tag: string | null,
): Record<ProjectFilter, number> {
  const result = {} as Record<ProjectFilter, number>;
  for (const filter of PROJECT_FILTERS) {
    result[filter] = filterEntries(entries, { filter, tag }).length;
  }
  return result;
}

/** El grid de proyectos solo existe si hay alguna entrada que no sea certificación. */
export function hasProjectGrid(entries: readonly Entry[]): boolean {
  return entries.some((entry) => entry.type !== 'cert');
}

/**
 * Tags que llevan a resultados reales en el grid: sin grid no hay ninguno; con grid, los que
 * `filterEntries` devuelve con ese tag (el filtro por tag incluye certificaciones). Un chip de skill
 * solo es un enlace si su tag está aquí.
 */
export function linkableTags(entries: readonly Entry[]): Set<string> {
  if (!hasProjectGrid(entries)) return new Set();
  return new Set(
    [...knownTags(entries)].filter(
      (tag) => filterEntries(entries, { filter: 'all', tag }).length > 0,
    ),
  );
}
