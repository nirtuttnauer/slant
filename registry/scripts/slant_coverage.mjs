// How much of the reference library Slant covers, by group and by status,
// and what each phase still owes. Reads the three reference lists
// (shared/slant-reference*.mjs); their tests check the claims in them.
//
//   npm run coverage:slant               prints the summary
//   npm run coverage:slant -- --markdown also writes outputs/slant-coverage.md (every module)
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { kitPieces } from '../shared/kit.mjs';
import { slantComponents } from '../shared/slant-components.mjs';
import { referenceGroups, referenceSource, referenceStatuses, slantReference } from '../shared/slant-reference.mjs';
import { webReference, webReferenceSource } from '../shared/slant-reference-web.mjs';
import { projectsReference, projectsReferenceSource } from '../shared/slant-reference-projects.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const pieceIds = new Set(kitPieces.map(piece => piece.id));

// A recipe counts as covered once its kit piece exists; until then it is planned.
const covered = entry => entry.status === 'have' || entry.status === 'extend' || (entry.status === 'recipe' && pieceIds.has(entry.piece));
const planned = entry => entry.status === 'add' || (entry.status === 'recipe' && !pieceIds.has(entry.piece));
const count = (list, test) => list.filter(test).length;
const percent = (part, whole) => `${Math.round((part / whole) * 100)}%`;

const total = slantReference.length;
const inScope = count(slantReference, entry => entry.status !== 'skip');
const coveredCount = count(slantReference, covered);

const rows = referenceGroups.map(group => {
  const entries = slantReference.filter(entry => entry.group === group);
  return [group, entries.length, ...referenceStatuses.map(status => count(entries, entry => entry.status === status)), count(entries, covered)];
});
const header = ['Group', 'Modules', ...referenceStatuses, 'Covered'];
const totals = ['Total', total, ...referenceStatuses.map(status => count(slantReference, entry => entry.status === status)), coveredCount];

const widths = header.map((_, column) => Math.max(...[header, ...rows, totals].map(row => String(row[column]).length)));
const line = row => row.map((cell, column) => column === 0 ? String(cell).padEnd(widths[column]) : String(cell).padStart(widths[column])).join('  ');

console.log(`Slant against ${referenceSource.name} (${referenceSource.total} modules, read ${referenceSource.read}); ${slantComponents.length} Slant components registered.\n`);
console.log(line(header));
for (const row of rows) console.log(line(row));
console.log(line(totals));
console.log(`\nCovered now: ${coveredCount} of ${total} (${percent(coveredCount, total)}), ${coveredCount} of ${inScope} in scope (${percent(coveredCount, inScope)}).`);

// What each phase still owes a reference list: modules to add, gaps to close.
function printOwed(list) {
  const phases = [...new Set(list.filter(entry => planned(entry) || entry.status === 'extend').map(entry => entry.phase))].sort((a, b) => a - b);
  console.log('\nOwed by phase:');
  for (const phase of phases) {
    const adds = list.filter(entry => planned(entry) && entry.phase === phase);
    const gaps = list.filter(entry => entry.status === 'extend' && entry.phase === phase);
    const name = entry => {
      if (entry.status === 'recipe') return `${entry.name} (recipe ${entry.piece})`;
      const others = entry.slant.filter(item => item !== entry.name);
      if (others.length === entry.slant.length) return `${entry.name} → ${entry.slant.join(', ')}`;
      return others.length ? `${entry.name} (+${others.join(', ')})` : entry.name;
    };
    const names = items => items.map(name).join(', ');
    console.log(`  P${phase}: ${adds.length} to add${adds.length ? ` (${names(adds)})` : ''}; ${gaps.length} to extend${gaps.length ? ` (${names(gaps)})` : ''}`);
  }
}
printOwed(slantReference);

// The web gallery, a second and more playful list, with no groups of its own.
const webCovered = count(webReference, covered);
const webInScope = count(webReference, entry => entry.status !== 'skip');
console.log(`\n${webReferenceSource.name} (${webReferenceSource.total} modules, read ${webReferenceSource.read}): ${referenceStatuses.map(status => `${count(webReference, entry => entry.status === status)} ${status}`).join(', ')}.`);
console.log(`Covered now: ${webCovered} of ${webReference.length} (${percent(webCovered, webReference.length)}), ${webCovered} of ${webInScope} in scope (${percent(webCovered, webInScope)}).`);
printOwed(webReference);

// Nir's own apps: the gaps they showed, a third list with no groups.
const projectsCovered = count(projectsReference, covered);
const projectsInScope = count(projectsReference, entry => entry.status !== 'skip');
const projectCount = Object.keys(projectsReferenceSource.projects).length;
console.log(`\n${projectsReferenceSource.name} (${projectsReference.length} gaps in ${projectCount} projects, read ${projectsReferenceSource.read}): ${referenceStatuses.map(status => `${count(projectsReference, entry => entry.status === status)} ${status}`).join(', ')}.`);
console.log(`Covered now: ${projectsCovered} of ${projectsReference.length} (${percent(projectsCovered, projectsReference.length)}), ${projectsCovered} of ${projectsInScope} in scope (${percent(projectsCovered, projectsInScope)}).`);
printOwed(projectsReference);

if (process.argv.includes('--markdown')) {
  const cell = text => String(text ?? '').replaceAll('|', '\\|');
  const detail = entry => entry.status === 'recipe' ? `kit piece \`${entry.piece}\`` : entry.note ?? entry.reason ?? '';
  const markdown = [
    `# Slant coverage against ${referenceSource.name}`,
    '',
    `${referenceSource.url}, read ${referenceSource.read}. Generated by \`npm run coverage:slant -- --markdown\`.`,
    '',
    `Covered now: **${coveredCount} of ${total}** (${percent(coveredCount, total)}); ${coveredCount} of ${inScope} in scope.`,
    '',
    `| ${header.join(' | ')} |`,
    `|${header.map((_, column) => column === 0 ? '---' : '---:').join('|')}|`,
    ...[...rows, totals].map(row => `| ${row.join(' | ')} |`),
    '',
    ...referenceGroups.flatMap(group => [
      `## ${group}`,
      '',
      '| Module | Status | Slant | Phase | Detail |',
      '|---|---|---|---|---|',
      ...slantReference.filter(entry => entry.group === group).map(entry =>
        `| ${entry.name} | ${entry.status} | ${cell(entry.slant.join(', '))} | ${entry.phase ? `P${entry.phase}` : ''} | ${cell(detail(entry))} |`),
      '',
    ]),
    `## ${webReferenceSource.name}`,
    '',
    `${webReferenceSource.url}, read ${webReferenceSource.read}. Covered now: **${webCovered} of ${webReference.length}**; ${webCovered} of ${webInScope} in scope.`,
    '',
    '| Module | Status | Slant | Phase | Detail |',
    '|---|---|---|---|---|',
    ...webReference.map(entry =>
      `| ${entry.name} | ${entry.status} | ${cell(entry.slant.join(', '))} | ${entry.phase ? `P${entry.phase}` : ''} | ${cell(detail(entry))} |`),
    '',
    `## ${projectsReferenceSource.name}`,
    '',
    `Read ${projectsReferenceSource.read}. Covered now: **${projectsCovered} of ${projectsReference.length}**; ${projectsCovered} of ${projectsInScope} in scope.`,
    '',
    '| Gap | Status | Slant | Phase | Detail | Sources |',
    '|---|---|---|---|---|---|',
    ...projectsReference.map(entry =>
      `| ${entry.name} | ${entry.status} | ${cell(entry.slant.join(', '))} | ${entry.phase ? `P${entry.phase}` : ''} | ${cell(detail(entry))} | ${cell(entry.sources.join(', '))} |`),
    '',
  ].join('\n');
  const path = resolve(root, 'outputs/slant-coverage.md');
  await mkdir(resolve(root, 'outputs'), { recursive: true });
  await writeFile(path, markdown);
  console.log(`\nWrote ${path}`);
}
