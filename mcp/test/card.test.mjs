// Keeps the server card (public/.well-known/mcp/server.json, served at
// https://tutn.io/.well-known/mcp/server.json) equal to what the server says
// about itself: its name, version, capabilities and tools.
//
//   npm test -w slant/mcp
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { card, connect, registry } from './helpers.mjs';

let session;
before(async () => {
  session = await connect();
});
after(() => session?.close());

test('the card has the top-level fields the docs page reads', () => {
  for (const key of ['name', 'title', 'version', 'description', 'tools']) assert.ok(card[key], `card.${key}`);
  assert.equal(card.transport.type, 'stdio');
  assert.equal(card.install.claudeCode, 'claude mcp add slant -- node /path/to/slant/mcp/bin/slant-mcp.mjs');
});

test('the card names the server and version the server reports', () => {
  const info = session.client.getServerVersion();
  assert.equal(card.name, info.name);
  assert.equal(card.title, info.title);
  assert.equal(card.version, registry.version);
  assert.equal(card.version, info.version);
  assert.deepEqual(card.capabilities.tools, session.client.getServerCapabilities().tools);
});

test('the card lists the tools tools/list does, with the same titles and descriptions', async () => {
  const { tools } = await session.client.listTools();
  const shape = list => list.map(({ name, title, description }) => ({ name, title, description })).sort((a, b) => a.name.localeCompare(b.name));
  assert.deepEqual(shape(card.tools), shape(tools));
});
