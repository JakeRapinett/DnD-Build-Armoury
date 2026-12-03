import { describe, expect, it } from 'vitest';
import sample from './fixtures/builds.sample.json';
import type { Build, BuildsFile } from '../src/types/build';
import { filterBuilds } from '../src/lib/filter';
import { groupBuilds } from '../src/lib/group';
import { decodeHash, emptyState, encodeHash } from '../src/lib/hash';
import { assetUrl } from '../src/lib/assets';
import { VALUES, taxonomy } from '../src/lib/taxonomy';

const builds = (sample as BuildsFile).builds as Build[];
const ids = (bs: Build[]) => bs.map((b) => b.id);

describe('filterBuilds', () => {
  it('returns everything with no filters', () => {
    expect(filterBuilds(builds, {}, '')).toHaveLength(builds.length);
  });
  it('ORs within a dimension', () => {
    const r = filterBuilds(builds, { role: ['Support', 'Control'] }, '');
    expect(ids(r).sort()).toEqual(
      ['hollow-warden-skirmisher', 'noble-genies-palalock', 'undead-death-knight'].sort(),
    );
  });
  it('ANDs across dimensions', () => {
    const r = filterBuilds(builds, { role: ['Striker'], tier: ['Tier 3'] }, '');
    expect(ids(r)).toEqual(['undead-death-knight']);
  });
  it('ignores an empty selection array', () => {
    expect(filterBuilds(builds, { role: [] }, '')).toHaveLength(builds.length);
  });
  it('searches name, class, species case-insensitively', () => {
    expect(ids(filterBuilds(builds, {}, 'BLADESINGER'))).toContain('bladesinger-blender');
    expect(ids(filterBuilds(builds, {}, 'shadar'))).toEqual(['bladesinger-blender']);
    expect(ids(filterBuilds(builds, {}, 'ranger'))).toEqual(['hollow-warden-skirmisher']);
  });
  it('searches pitch and combines with filters', () => {
    const b = builds[0];
    const word = b.pitch.split(/\s+/).find((w) => w.length > 5)!;
    expect(ids(filterBuilds(builds, {}, word.toUpperCase()))).toContain(b.id);
    expect(filterBuilds(builds, { tier: ['Tier 4'] }, word)).toHaveLength(0);
  });
});

describe('groupBuilds', () => {
  it('uses taxonomy order and repeats multi-valued builds with a marker', () => {
    const shelves = groupBuilds(builds, 'role');
    expect(shelves.map((s) => s.key)).toEqual(['Striker', 'Frontline Tank', 'Control', 'Support']);
    const tank = shelves.find((s) => s.key === 'Frontline Tank')!;
    expect(tank.entries[0].repeated).toBe(true);
    const support = shelves.find((s) => s.key === 'Support')!;
    expect(support.entries[0].build.id).toBe('noble-genies-palalock');
    const total = shelves.reduce((n, s) => n + s.entries.length, 0);
    expect(total).toBe(builds.reduce((n, b) => n + b.role.length, 0));
  });
  it('never repeats single-valued dimensions', () => {
    const shelves = groupBuilds(builds, 'casting');
    expect(shelves.every((s) => s.entries.every((e) => !e.repeated))).toBe(true);
    expect(shelves.reduce((n, s) => n + s.entries.length, 0)).toBe(builds.length);
  });
  it('omits empty shelves by default and keeps them on request', () => {
    expect(groupBuilds(builds, 'tier').map((s) => s.key)).toEqual(['Tier 2', 'Tier 3']);
    expect(groupBuilds(builds, 'tier', true)).toHaveLength(4);
    expect(groupBuilds([], 'role')).toEqual([]);
  });
});

describe('hash', () => {
  it('round-trips state', () => {
    const s = {
      filters: { role: ['Striker', 'Frontline Tank'], tier: ['Tier 2'] },
      q: 'lock & key,ü',
      group: 'range' as const,
      b: 'bladesinger-blender',
    };
    expect(decodeHash(encodeHash(s))).toEqual(s);
  });
  it('encodes the documented shape and omits defaults', () => {
    expect(encodeHash({ ...emptyState(), filters: { role: ['Striker', 'Support'] } })).toBe(
      '#/?role=Striker,Support',
    );
    expect(encodeHash(emptyState())).toBe('#/');
  });
  it('ignores an unknown b and out-of-taxonomy values', () => {
    const known = new Set(['a']);
    expect(decodeHash('#/?b=nope', known).b).toBeNull();
    expect(decodeHash('#/?b=a', known).b).toBe('a');
    expect(decodeHash('#/?role=Bard,Support&group=nope').filters.role).toEqual(['Support']);
    expect(decodeHash('#/?group=nope').group).toBe('role');
  });
  it('survives empty and malformed hashes', () => {
    expect(decodeHash('')).toEqual(emptyState());
    expect(decodeHash('#/?q=%E0%A4%A&&=')).toBeTruthy();
  });
  it('taxonomy values contain no commas', () => {
    for (const vals of Object.values(VALUES)) for (const v of vals) expect(v).not.toContain(',');
  });
});

describe('assetUrl', () => {
  it('joins base and path', () => {
    expect(assetUrl('art/x.webp', './')).toBe('./art/x.webp');
    expect(assetUrl('pdfs/a.pdf', '/build-armoury/')).toBe('/build-armoury/pdfs/a.pdf');
    expect(assetUrl('/pdfs/a.pdf', '/build-armoury')).toBe('/build-armoury/pdfs/a.pdf');
  });
});

describe('taxonomy', () => {
  it('has labels for every dimension', () => {
    for (const k of Object.keys(VALUES)) expect(taxonomy.labels).toHaveProperty(k);
  });
});
