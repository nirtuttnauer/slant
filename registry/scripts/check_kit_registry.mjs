// The kit registry (shared/kit.mjs) must match the pieces the Lab exports:
// every id in each category's index (src/lab/kit/<category>/index.ts, from
// kitCategories), no more and no less, each with its SwiftUI twin on disk.
//   npm run check:kit
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { kitCategories, kitPieces, swiftFile } from '../shared/kit.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const ids = new Set();
for (const category of kitCategories) {
  for (const match of (await readFile(resolve(root, category.directory, 'index.ts'), 'utf8')).matchAll(/\bid: '([^']+)'/g)) ids.add(match[1]);
}

const registered = new Set(kitPieces.map(piece => piece.id));
const problems = [];
for (const id of ids) if (!registered.has(id)) problems.push(`"${id}" is exported by the Lab but missing from shared/kit.mjs`);
for (const id of registered) if (!ids.has(id)) problems.push(`"${id}" is in shared/kit.mjs but the Lab exports no such piece`);
for (const piece of kitPieces) if (!existsSync(resolve(root, swiftFile(piece)))) problems.push(`${piece.slug}: ${swiftFile(piece)} does not exist`);
if (problems.length) { for (const problem of problems) console.error(`✖ ${problem}`); process.exit(1); }
console.log(`Kit registry matches the Lab: ${kitPieces.length} pieces, each with a SwiftUI twin.`);
