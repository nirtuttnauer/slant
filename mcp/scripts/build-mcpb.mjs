// Builds dist/slant-mcp.mcpb, the server as an MCP Bundle: one file that
// Claude Desktop installs with a double click and that Smithery accepts for
// local servers. The bundle carries its own production node_modules, so it is
// staged in a temporary folder with a plain `npm install --omit=dev` there
// (the workspace hoists dependencies to the repository root, out of reach).
//
//   npm run build:mcpb -w @tutn/slant-mcp
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MCPB = '@anthropic-ai/mcpb@2.1.2';
const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));

if (manifest.version !== pkg.version) {
  console.error(`manifest.json is ${manifest.version} but package.json is ${pkg.version}`);
  process.exit(1);
}

const stage = mkdtempSync(join(tmpdir(), 'slant-mcpb-'));
try {
  for (const entry of ['bin', 'src', 'data', 'README.md', 'LICENSE', 'manifest.json']) {
    cpSync(join(root, entry), join(stage, entry), { recursive: true });
  }
  // Only what the server needs at run time.
  const { name, version, type, dependencies } = pkg;
  writeFileSync(join(stage, 'package.json'), `${JSON.stringify({ name, version, type, private: true, dependencies }, null, 2)}\n`);

  const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
  run('npm', ['install', '--omit=dev', '--no-audit', '--no-fund', '--ignore-scripts'], stage);
  run('npx', ['--yes', MCPB, 'validate', join(stage, 'manifest.json')], stage);

  const out = join(root, 'dist');
  mkdirSync(out, { recursive: true });
  run('npx', ['--yes', MCPB, 'pack', stage, join(out, 'slant-mcp.mcpb')], stage);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
