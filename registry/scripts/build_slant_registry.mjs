// Writes Slant's machine-readable registry for agents and tools, built by
// scripts/slant-registry.lib.mjs: public/kit/registry.json (the index:
// components, docs pages, recipes, conventions, themes and tokens),
// public/kit/r/<Name>.json (one file per component: docs, props, usage,
// keyboard, accessibility, classes, tokens and source) and
// public/kit/r/recipes/<slug>.json (each Lab recipe with its React and SwiftUI
// source), served from https://tutn.io/kit/. packages/slant-mcp/data/ gets
// the same files byte for byte: the MCP server's bundled copy. The MCP
// package and its server card take the registry's version.
//
//   npm run build:registry     writes both copies and removes stale r/ files
//   npm run check:registry     fails when a file has drifted or is stale (CI)
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSlantRegistry, registryFiles } from './slant-registry.lib.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const targets = ['registry/data', 'mcp/data'];
const write = process.argv.includes('--write');

async function filesUnder(directory) {
  const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
  const nested = await Promise.all(entries.map(entry => {
    const path = resolve(directory, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  }));
  return nested.flat();
}

const result = await buildSlantRegistry();
const files = registryFiles(result);
const drifted = [];
const stale = [];
for (const target of targets) {
  const base = resolve(root, target);
  for (const [path, content] of files) {
    const full = resolve(base, path);
    if (await readFile(full, 'utf8').catch(() => null) === content) continue;
    drifted.push(`${target}/${path}`);
    if (write) {
      await mkdir(dirname(full), { recursive: true });
      await writeFile(full, content);
    }
  }
  for (const full of await filesUnder(resolve(base, 'r'))) {
    const path = relative(base, full).split(sep).join('/');
    if (files.has(path)) continue;
    stale.push(`${target}/${path}`);
    if (write) await rm(full);
  }
}

// The MCP server reports the registry's version, and its package and card
// state it too: keep both in step, so a kit release needs no hand edit.
for (const path of ['mcp/package.json', 'mcp/server.json']) {
  const current = await readFile(resolve(root, path), 'utf8');
  const line = /^ {2}"version": "[^"]*",$/m;
  if (!line.test(current)) throw new Error(`${path} has no top-level "version" line.`);
  const next = current.replace(line, `  "version": "${result.registry.version}",`);
  if (next === current) continue;
  drifted.push(path);
  if (write) await writeFile(resolve(root, path), next);
}

const summary = `${Object.keys(result.items).length} components, ${Object.keys(result.recipes).length} recipes, ${result.registry.tokens.length} tokens`;
if (write) {
  console.log(`Wrote the Slant registry (${summary}) to ${targets.join(' and ')}: ${drifted.length} files changed, ${stale.length} stale files removed.`);
} else if (drifted.length || stale.length) {
  for (const path of drifted.slice(0, 10)) console.error(`✖ ${path} is out of date.`);
  if (drifted.length > 10) console.error(`  …and ${drifted.length - 10} more.`);
  for (const path of stale) console.error(`✖ ${path} is stale.`);
  console.error('The Slant registry is out of date; run npm run build:registry.');
  process.exit(1);
} else {
  console.log(`The Slant registry matches the source: ${summary}, in ${targets.join(' and ')}.`);
}
