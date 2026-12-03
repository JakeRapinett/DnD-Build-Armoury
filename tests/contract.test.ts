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

describe('builds data validates against shared/builds.schema.json', () => {
  it('sample fixture', () => check('tests/fixtures/builds.sample.json'));

  const generated = 'src/data/builds.json';
  // Under CI the file must exist, so the check never skips there (R2 M1).
  it.skipIf(!existsSync(generated) && !process.env.CI)('src/data/builds.json', () => check(generated));

  it('rejects an invalid build', () => {
    expect(validate({ schema: 1, builds: [{ id: 'x' }] })).toBe(false);
  });
});
