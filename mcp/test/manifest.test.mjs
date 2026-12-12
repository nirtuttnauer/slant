// Keeps manifest.json, the MCP Bundle manifest, equal to the server card and
// package.json: the same version, entry point and tools.
//
//   npm test -w @tutn/slant-mcp
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const readJson = url => JSON.parse(readFileSync(url, 'utf8'));
const manifest = readJson(new URL('../manifest.json', import.meta.url));
const card = readJson(new URL('../server.json', import.meta.url));
const packageJson = readJson(new URL('../package.json', import.meta.url));

test('the bundle manifest has the version package.json has', () => {
  assert.equal(manifest.version, packageJson.version);
  assert.equal(manifest.compatibility.runtimes.node, packageJson.engines.node);
});

test('the bundle manifest starts the bin that exists', () => {
  assert.equal(manifest.server.type, 'node');
  assert.ok(existsSync(new URL(`../${manifest.server.entry_point}`, import.meta.url)), manifest.server.entry_point);
  assert.deepEqual(manifest.server.mcp_config.args, [`\${__dirname}/${manifest.server.entry_point}`]);
});

test('the bundle manifest lists the tools the server card does', () => {
  const shape = list => list.map(({ name, description }) => ({ name, description })).sort((a, b) => a.name.localeCompare(b.name));
  assert.deepEqual(shape(manifest.tools), shape(card.tools));
});
