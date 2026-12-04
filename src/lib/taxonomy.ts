import taxonomyJson from '../../shared/taxonomy.json';
import { CASTINGS, PRIMARY_STATS, RANGES, ROLES, STRUCTURES, TIERS } from '../types/build';
import type { Build } from '../types/build';

export const taxonomy = taxonomyJson;

/** The six filterable dimensions, in sidebar order. */
export const DIMENSIONS = ['role', 'range', 'structure', 'primaryStat', 'tier', 'casting'] as const;
export type Dimension = (typeof DIMENSIONS)[number];

/** Groupable dimensions (shelves). Structure is filterable but not a shelf grouping. */
export const GROUP_DIMENSIONS = ['role', 'range', 'tier', 'primaryStat', 'casting'] as const;
export type GroupDimension = (typeof GROUP_DIMENSIONS)[number];

/** Group-by modes: 'none' is one flat A-Z shelf; the rest group by a dimension. */
export const GROUP_MODES = ['none', ...GROUP_DIMENSIONS] as const;
export type GroupMode = (typeof GROUP_MODES)[number];

export const VALUES: Record<Dimension, readonly string[]> = {
  role: ROLES,
  range: RANGES,
  structure: STRUCTURES,
  primaryStat: PRIMARY_STATS,
  tier: TIERS,
  casting: CASTINGS,
};

/** Values of a build for one dimension, always as an array. */
export function valuesOf(build: Build, dim: Dimension): readonly string[] {
  const v = build[dim];
  return Array.isArray(v) ? v : [v];
}
