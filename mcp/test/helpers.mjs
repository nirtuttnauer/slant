// Test helpers: start bin/slant-mcp.mjs on stdio and connect the SDK client to
// it, the way an agent's MCP client does. Nothing here reaches the network.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { getDefaultEnvironment, StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export const bin = fileURLToPath(new URL('../bin/slant-mcp.mjs', import.meta.url));
export const bundledRegistryPath = fileURLToPath(new URL('../data/registry.json', import.meta.url));
export const dataDir = fileURLToPath(new URL('../data/', import.meta.url));
export const readJson = url => JSON.parse(readFileSync(url, 'utf8'));
export const registry = readJson(new URL('../data/registry.json', import.meta.url));
export const card = readJson(new URL('../server.json', import.meta.url));
export const packageJson = readJson(new URL('../package.json', import.meta.url));

// A connected client, and the server's stderr so far. The environment is the
// SDK's safe default, so a SLANT_REGISTRY in the developer's shell stays out.
export async function connect(args = [], env = {}) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [bin, ...args],
    env: { ...getDefaultEnvironment(), ...env },
    stderr: 'pipe',
  });
  let stderr = '';
  transport.stderr.on('data', chunk => {
    stderr += chunk;
  });
  const client = new Client({ name: 'slant-mcp-test', version: '0.0.0' });
  await client.connect(transport);
  return { client, stderr: () => stderr, close: () => client.close() };
}

// The text of a tool result.
export const textOf = result => result.content.filter(part => part.type === 'text').map(part => part.text).join('\n');
