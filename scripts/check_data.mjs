// CI guard (R2 M1): fail when src/data/builds.json is absent, or when any image or PDF
// path in it has no file under public/. Usage: node scripts/check_data.mjs [builds.json] [publicDir]
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const file = process.argv[2] ?? 'src/data/builds.json';
const pub = process.argv[3] ?? 'public';

if (!existsSync(file)) {
  console.error(`error: ${file} is missing. Run sync and commit its output.`);
  process.exit(1);
}
const data = JSON.parse(readFileSync(file, 'utf8'));
const paths = [];
for (const b of data.builds ?? []) {
  if (b.image) paths.push(b.image.card, b.image.full);
  for (const p of b.pdfs ?? []) paths.push(p.file);
}
const missing = paths.filter((p) => !existsSync(join(pub, p)));
for (const p of missing) console.error(`error: ${p} is referenced by ${file} but missing under ${pub}/`);
if (missing.length) process.exit(1);
console.log(`${file}: ${data.builds?.length ?? 0} builds, ${paths.length} asset paths, all present.`);
