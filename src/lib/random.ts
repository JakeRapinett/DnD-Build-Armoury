import type { Build } from '../types/build';

/**
 * Pick one build from `pool` at random. A build counts once however many shelves it appears on.
 * Skips `currentId` when another build exists; with only that build it returns it again.
 * Returns null for an empty pool. `rng` returns [0, 1) and is injectable for tests.
 */
export function pickRandomBuild(pool: readonly Build[], currentId: string | null, rng: () => number = Math.random): Build | null {
  const unique = [...new Map(pool.map((b) => [b.id, b])).values()];
  const others = unique.filter((b) => b.id !== currentId);
  const from = others.length > 0 ? others : unique;
  if (from.length === 0) return null;
  return from[Math.min(from.length - 1, Math.floor(rng() * from.length))];
}
