import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { kitVersion } from './kit.mjs';
import { slantComponentGroups, slantComponents } from './slant-components.mjs';
import { slantDocs } from './slant-docs.mjs';

const source = path => readFileSync(new URL(`../../react/src/${path}`, import.meta.url), 'utf8');
const isDirectory = path => { try { return statSync(new URL(`../../react/src/${path}`, import.meta.url)).isDirectory(); } catch { return false; } };
const semver = version => version.split('.').map(Number);
const atMost = (a, b) => { const [x, y] = [semver(a), semver(b)]; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]; return true; };

// The component groups are the folders the package root re-exports (theme.ts
// and icons.tsx are files, not groups); each group's index.ts lists its value
// exports by name: `export { Button, type ButtonProps } from './Button'`.
const groups = [...source('index.ts').matchAll(/^export \* from '\.\/(\w+)'/gm)].map(match => match[1]).filter(isDirectory);
const valueExports = group => {
  const text = source(`${group}/index.ts`);
  assert.doesNotMatch(text, /^export \*/m, `${group}/index.ts names its exports instead of re-exporting a whole module`);
  return [...text.matchAll(/export\s*\{([^}]*)\}\s*from/g)]
    .flatMap(match => match[1].split(','))
    .map(name => name.trim())
    .filter(name => name && !name.startsWith('type '))
    .map(name => name.split(/\s+as\s+/).pop());
};

test('the registry groups are the folders the package exports', () => {
  assert.deepEqual([...groups].sort(), [...slantComponentGroups].sort());
});

test('every component is registered once, with a docs page and a released version', () => {
  const names = slantComponents.map(entry => entry.name);
  assert.equal(new Set(names).size, names.length, 'Component names are unique');
  const exported = slantComponents.flatMap(entry => entry.exports);
  assert.equal(new Set(exported).size, exported.length, 'No export belongs to two components');
  const docs = new Set(slantDocs.map(entry => entry.slug));
  for (const entry of slantComponents) {
    assert.match(entry.name, /^[A-Z][A-Za-z]+$/, entry.name);
    assert.ok(entry.exports.length >= 1, `${entry.name} has exports`);
    assert.ok(slantComponentGroups.includes(entry.group), `${entry.name}: group ${entry.group}`);
    assert.ok(docs.has(entry.docs), `${entry.name}: docs page "${entry.docs}" is in shared/slant-docs.mjs`);
    assert.match(entry.since, /^\d+\.\d+\.\d+$/, `${entry.name}: since`);
    assert.ok(atMost(entry.since, kitVersion), `${entry.name}: since ${entry.since} is not after ${kitVersion}`);
    assert.ok(['stable', 'beta', 'deprecated'].includes(entry.status), `${entry.name}: status`);
  }
});

test('the registry lists exactly the value exports of each group', () => {
  for (const group of groups) {
    const registered = slantComponents.filter(entry => entry.group === group).flatMap(entry => entry.exports).sort();
    assert.deepEqual(registered, valueExports(group).sort(), `react/src/${group}/index.ts and shared/slant-components.mjs differ`);
  }
});

// One page per component. The loaders share one page by design: the nine
// deprecated figures are variants of Loader and are documented on its page.
test('every component has a docs page of its own', () => {
  const shared = new Set(['loaders']);
  const owners = new Map();
  for (const entry of slantComponents) {
    if (shared.has(entry.docs)) continue;
    assert.ok(!owners.has(entry.docs), `${entry.name} and ${owners.get(entry.docs)} share the docs page "${entry.docs}"; give each its own`);
    owners.set(entry.docs, entry.name);
  }
  const loaders = slantComponents.filter(entry => entry.group === 'loaders');
  assert.ok(loaders.every(entry => entry.docs === 'loaders'), 'Every loader is documented on the Loader page');
  assert.deepEqual(loaders.filter(entry => entry.status !== 'deprecated').map(entry => entry.name), ['Loader'], 'Loader is the one current loader; the figures are its variants');
});
