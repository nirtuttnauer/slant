// Writes Slant's theme tokens everywhere they are used, from one source,
// shared/kit-tokens.json: the theme rules in packages/slant/src/styles/tokens.css,
// the `themes` list in packages/slant/src/theme.ts, the static themes in
// TUTNTheme.swift, and the hosted public/kit/slant.css (the whole Slant
// stylesheet) and public/kit/tokens.json. A contrast gate runs first, so a
// theme cannot regress below the minimums in the source.
//
//   npm run build:tokens     writes
//   npm run check:tokens     fails when any target has drifted (CI)
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastReport, renderCss, renderSwift, renderThemes, replaceBetween, resolveTokens } from './kit-tokens.lib.mjs';
import { kitLicense, kitName, kitRepo, kitVersion } from '../shared/kit.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const file = path => resolve(root, path);
const write = process.argv.includes('--write');

const source = JSON.parse(await readFile(file('registry/shared/kit-tokens.json'), 'utf8'));
const themes = resolveTokens(source);

const report = contrastReport(source, themes);
const failing = report.filter(entry => !entry.ok);
for (const entry of failing) console.error(`✖ ${entry.theme}: ${entry.pair} is ${entry.ratio}:1, needs ${entry.minimum}:1`);
if (failing.length) { console.error('Contrast gate failed; adjust shared/kit-tokens.json.'); process.exit(1); }

const targets = [
  { path: 'react/src/styles/tokens.css', start: '/* @tokens:start */', end: '/* @tokens:end */', body: renderCss(themes, source.scale) },
  { path: 'react/src/theme.ts', start: '// @themes:start', end: '// @themes:end', body: renderThemes(themes) },
  { path: 'swift/TUTNKit/Sources/TUTNKit/Theme/TUTNTheme.swift', start: '// @tokens:start', end: '// @tokens:end', body: renderSwift(themes) },
];
const drifted = [];
const rendered = new Map();
for (const target of targets) {
  const current = await readFile(file(target.path), 'utf8');
  const next = replaceBetween(current, target.start, target.end, target.body);
  rendered.set(target.path, next);
  if (next !== current) {
    drifted.push(target.path);
    if (write) await writeFile(file(target.path), next);
  }
}

// The hosted stylesheet: the whole Slant stylesheet, the package's partials in
// the order its index.css imports them (with the tokens as just rendered).
const index = await readFile(file('react/src/styles/index.css'), 'utf8');
const partials = [...index.matchAll(/@import '\.\/([^']+)';/g)].map(match => match[1]);
const styles = await Promise.all(partials.map(async partial => {
  const path = `react/src/styles/${partial}`;
  return rendered.get(path) ?? await readFile(file(path), 'utf8');
}));
const hosted = [
  `/* ${kitName} ${kitVersion}: the whole stylesheet, hosted. ${kitLicense}. ${kitRepo}`,
  '   Wrap your markup in <div class="slant" data-theme="sage|moon|ember|paper">,',
  '   then use the sl-* classes, or install the package: npm i @tutn/slant. */',
  '', ...styles.map(style => style.trimEnd()), '',
].join('\n');
const withoutNotes = values => JSON.parse(JSON.stringify(values, (key, value) => key.startsWith('_') ? undefined : value));
const tokensJson = JSON.stringify({
  name: kitName, version: kitVersion, license: kitLicense,
  themes: Object.fromEntries(themes.map(theme => [theme.id, { name: theme.name, scheme: theme.scheme, color: { ...theme.color, ...theme.derived }, radius: theme.radius, shadow: theme.shadow }])),
  scale: withoutNotes(source.scale),
}, null, 2) + '\n';
for (const [path, body] of [['registry/data/slant.css', hosted], ['registry/data/tokens.json', tokensJson]]) {
  const current = await readFile(file(path), 'utf8').catch(() => '');
  if (current !== body) {
    drifted.push(path);
    if (write) { await mkdir(file('registry/data'), { recursive: true }); await writeFile(file(path), body); }
  }
}

if (write) console.log(drifted.length ? `Wrote ${drifted.length} file(s): ${drifted.join(', ')}` : 'Everything was already up to date.');
else if (drifted.length) { console.error(`Out of date: ${drifted.join(', ')}. Run \`npm run build:tokens\`.`); process.exit(1); }
else console.log(`Tokens are in step across ${targets.length + 2} files; contrast gate passed (${report.length} checks).`);
