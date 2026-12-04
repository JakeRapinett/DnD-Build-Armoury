import type { Build } from '../types/build';
import { VALUES, valuesOf } from './taxonomy';
import type { GroupMode } from './taxonomy';

/** Key of the single shelf in 'none' mode. The UI hides its heading. */
export const NO_GROUP_KEY = 'All builds (A-Z)';

export interface ShelfEntry {
  build: Build;
  /** True when the build also sits on another shelf of this grouping (role and range only). */
  repeated: boolean;
}

export interface Shelf {
  key: string;
  entries: ShelfEntry[];
}

/**
 * One shelf per taxonomy value, in taxonomy order. Shelves with no builds are omitted
 * unless includeEmpty is set. Input order is kept within a shelf.
 */
export function groupBuilds(builds: readonly Build[], dim: GroupMode, includeEmpty = false): Shelf[] {
  if (dim === 'none') {
    // One flat shelf, each build once, sorted by name (case-insensitive, locale-aware).
    const sorted = [...builds].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
    const entries = sorted.map((build): ShelfEntry => ({ build, repeated: false }));
    return entries.length || includeEmpty ? [{ key: NO_GROUP_KEY, entries }] : [];
  }
  const shelves = VALUES[dim].map((key): Shelf => ({ key, entries: [] }));
  for (const build of builds) {
    const vals = valuesOf(build, dim);
    const repeated = vals.length > 1;
    for (const shelf of shelves) {
      if (vals.includes(shelf.key)) shelf.entries.push({ build, repeated });
    }
  }
  return includeEmpty ? shelves : shelves.filter((s) => s.entries.length > 0);
}
