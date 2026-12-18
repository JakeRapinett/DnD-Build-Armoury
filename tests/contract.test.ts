import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import taxonomy from '../shared/taxonomy.json';
import schema from '../shared/builds.schema.json';
import {
  CASTINGS,
  EDITIONS,
  PRIMARY_STATS,
  RANGES,
  ROLES,
  STRUCTURES,
  TIERS,
} from '../src/types/build';

describe('src/types/build.ts matches shared/taxonomy.json', () => {
  const pairs: [string, readonly string[], readonly string[]][] = [
    ['role', ROLES, taxonomy.role],
    ['range', RANGES, taxonomy.range],
    ['structure', STRUCTURES, taxonomy.structure],
    ['primaryStat', PRIMARY_STATS, taxonomy.primaryStat],
    ['tier', TIERS, taxonomy.tier],
    ['casting', CASTINGS, taxonomy.casting],
    ['edition', EDITIONS, taxonomy.edition],
  ];
  it.each(pairs)('%s', (_name, ts, json) => {
    expect([...ts]).toEqual(json);
  });
});

const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema);

function check(path: string) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  const ok = validate(data);
  expect(ok, JSON.stringify(validate.errors, null, 2)).toBe(true);
}

describe('recommendedMagicItems is optional text (R11)', () => {
  const base = JSON.parse(readFileSync('tests/fixtures/builds.sample.json', 'utf8'));
  it('is valid when absent and when text, invalid when empty or not a string', () => {
    const run = (v: unknown) => {
      const d = structuredClone(base);
      if (v === undefined) delete d.builds[0].recommendedMagicItems;
      else d.builds[0].recommendedMagicItems = v;
      return validate(d);
    };
    expect(run(undefined)).toBe(true);
    expect(run('- x')).toBe(true);
    expect(run('')).toBe(false);
    expect(run(5)).toBe(false);
  });
});

describe('characterName, imageAlt and backstory are optional text (R17)', () => {
  const base = JSON.parse(readFileSync('tests/fixtures/builds.sample.json', 'utf8'));
  it.each(['characterName', 'imageAlt', 'backstory'])('%s: valid when absent or text, invalid when empty or not a string', (key) => {
    const run = (v: unknown) => {
      const d = structuredClone(base);
      if (v === undefined) delete d.builds[0][key];
      else d.builds[0][key] = v;
      return validate(d);
    };
    expect(run(undefined)).toBe(true);
    expect(run('text')).toBe(true);
    expect(run('')).toBe(false);
    expect(run(5)).toBe(false);
  });
  it('rejects the snake_case frontmatter names in builds.json', () => {
    const d = structuredClone(base);
    d.builds[0].character_name = 'x';
    expect(validate(d)).toBe(false);
  });
});

describe('Summoner role and Mid-Range range (R16)', () => {
  const base = JSON.parse(readFileSync('tests/fixtures/builds.sample.json', 'utf8'));
  it('validates, keeps display order, and still rejects unknown values', () => {
    expect(taxonomy.role.slice(-2)).toEqual(['Support', 'Summoner']);
    expect(taxonomy.range).toEqual(['Melee', 'Mid-Range', 'Ranged', 'Skirmisher']);
    const d = structuredClone(base);
    d.builds[0].role = ['Summoner'];
    d.builds[0].range = ['Mid-Range'];
    expect(validate(d), JSON.stringify(validate.errors)).toBe(true);
    d.builds[0].role = ['Blaster'];
    expect(validate(d)).toBe(false);
  });
});

describe('builds data validates against shared/builds.schema.json', () => {
  it('sample fixture', () => check('tests/fixtures/builds.sample.json'));

  const generated = 'src/data/builds.json';
  // Under CI the file must exist, so the check never skips there (R2 M1).
  it.skipIf(!existsSync(generated) && !process.env.CI)('src/data/builds.json', () => check(generated));

  it('rejects an invalid build', () => {
    expect(validate({ schema: 1, builds: [{ id: 'x' }] })).toBe(false);
  });
});
