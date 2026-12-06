#!/usr/bin/env node
// slant-mcp: the Slant MCP server on stdio. It answers a coding agent's
// questions about Slant (components, props, usage, conventions, tokens, themes
// and recipes) from a registry: --registry <url|path>, else SLANT_REGISTRY,
// else the copy bundled in ../data. Stdout carries only protocol messages;
// warnings go to stderr.
//
//   node slant/mcp/bin/slant-mcp.mjs
//   node slant/mcp/bin/slant-mcp.mjs --registry https://tutn.io/kit/registry.json
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadSlantData } from '../src/data.mjs';
import { createSlantServer } from '../src/server.mjs';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const help = `slant-mcp ${version}: the Slant MCP server, on stdio.

Usage: slant-mcp [--registry <url|path>]

Options:
  --registry <url|path>  The registry.json to answer from, e.g.
                         https://tutn.io/kit/registry.json. Defaults to the
                         SLANT_REGISTRY environment variable, then to the copy
                         bundled with the server. A remote registry that fails
                         to load falls back to the bundle.
  -h, --help             Show this help.
  -v, --version          Show the version.

Add it to Claude Code:
  claude mcp add slant -- node /path/to/slant/mcp/bin/slant-mcp.mjs
`;

let options;
try {
  ({ values: options } = parseArgs({
    options: {
      registry: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  }));
} catch (error) {
  process.stderr.write(`slant-mcp: ${error.message}\n\n${help}`);
  process.exit(2);
}

if (options.help) {
  process.stdout.write(help);
  process.exit(0);
}
if (options.version) {
  process.stdout.write(`${version}\n`);
  process.exit(0);
}

try {
  const data = await loadSlantData({ registry: options.registry || process.env.SLANT_REGISTRY || undefined });
  const server = createSlantServer(data);
  await server.connect(new StdioServerTransport());
  process.stderr.write(`slant-mcp: serving Slant ${data.registry.version} from ${data.location}\n`);
} catch (error) {
  process.stderr.write(`slant-mcp: ${error.message}\n`);
  process.exit(1);
}
