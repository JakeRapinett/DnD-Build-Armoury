import type { Build } from '../types/build';
import { DIMENSIONS, valuesOf } from './taxonomy';
import type { Dimension } from './taxonomy';

export type Filters = Partial<Record<Dimension, string[]>>;

export function searchText(b: Build): string {
  return [b.name, b.tagline, b.species, ...b.classes.map((c) => c.class), b.pitch].join('\n').toLowerCase();
}

/** OR within a dimension, AND across dimensions; text is a case-insensitive substring match. */
export function filterBuilds(builds: readonly Build[], filters: Filters, query: string): Build[] {
  const q = query.trim().toLowerCase();
  return builds.filter((b) => {
    for (const dim of DIMENSIONS) {
      const sel = filters[dim];
      if (sel && sel.length > 0 && !valuesOf(b, dim).some((v) => sel.includes(v))) return false;
    }
    return q === '' || searchText(b).includes(q);
  });
}
