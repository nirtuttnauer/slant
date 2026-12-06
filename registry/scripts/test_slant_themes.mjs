// Runs Slant's story tests (vitest.config.ts) once per kit theme, so every
// play function and its axe check pass in Sage, Moon, Ember and Paper; the
// colours, and so the contrast, differ per theme. Direction is covered by the
// stories that render in <Slant dir="rtl"> themselves. Exits non-zero if any
// theme fails or reports a skipped test. Name theme ids to run only those
// (CI runs one theme per job, in parallel).
//
//   npm run test:slant
//   npm run test:slant -- sage moon
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const source = JSON.parse(readFileSync(new URL('../shared/kit-tokens.json', import.meta.url), 'utf8'));
const allThemes = Object.entries(source.themes).map(([id, theme]) => ({ id, name: theme.name }));
const wanted = process.argv.slice(2).filter(arg => arg !== '--');
const unknown = wanted.filter(id => !allThemes.some(theme => theme.id === id));
if (unknown.length) {
  console.error(`Unknown theme: ${unknown.join(', ')}. Themes: ${allThemes.map(theme => theme.id).join(', ')}`);
  process.exit(1);
}
const themes = wanted.length ? allThemes.filter(theme => wanted.includes(theme.id)) : allThemes;

const results = [];
for (const theme of themes) {
  console.log(`\n── ${theme.name} ──`);
  const run = spawnSync('npx', ['vitest', 'run'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', env: { ...process.env, SLANT_THEME: theme.id } });
  process.stdout.write(run.stdout);
  // Strip colour codes: CI forces colour, and they break the line match.
  const summary = run.stdout.replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g'), '').match(/^\s*Tests\s+(.+)$/m)?.[1]?.trim() ?? 'no summary';
  const skipped = /\bskipped\b|\btodo\b/.test(summary);
  results.push({ theme: theme.name, ok: run.status === 0 && !skipped, summary });
}

console.log('\nSlant stories per theme:');
for (const result of results) console.log(`  ${result.ok ? '✓' : '✖'} ${result.theme.padEnd(6)} ${result.summary}`);
process.exit(results.every(result => result.ok) ? 0 : 1);
