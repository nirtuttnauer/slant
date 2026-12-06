// The command line: --help, --version, bad flags, the registry location from
// --registry or SLANT_REGISTRY (a path, or a URL served on 127.0.0.1 here),
// the fallback to the bundle when a remote registry fails, and a raw stdio
// exchange whose stdout is nothing but JSON-RPC.
//
//   npm test -w packages/slant-mcp
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { promisify } from 'node:util';
import { bin, bundledRegistryPath, connect, dataDir, packageJson, registry, textOf } from './helpers.mjs';

const run = promisify(execFile);
const fail = (args) => run(process.execPath, [bin, ...args]).then(() => assert.fail('expected a non-zero exit'), error => error);

describe('flags', () => {
  test('--version prints the package version', async () => {
    const { stdout } = await run(process.execPath, [bin, '--version']);
    assert.equal(stdout, `${packageJson.version}\n`);
  });

  test('--help prints the usage', async () => {
    const { stdout } = await run(process.execPath, [bin, '--help']);
    assert.match(stdout, /Usage: slant-mcp \[--registry <url\|path>\]/);
    assert.match(stdout, /SLANT_REGISTRY/);
  });

  test('an unknown flag exits 2 with the usage on stderr', async () => {
    const error = await fail(['--nope']);
    assert.equal(error.code, 2);
    assert.equal(error.stdout, '');
    assert.match(error.stderr, /Usage:/);
  });

  test('a registry that does not exist exits 1', async () => {
    const error = await fail(['--registry', resolve(dataDir, 'missing.json')]);
    assert.equal(error.code, 1);
    assert.match(error.stderr, /missing\.json/);
  });
});

describe('registry location', () => {
  test('--registry takes a local path to registry.json', async () => {
    const session = await connect(['--registry', bundledRegistryPath]);
    try {
      const button = await session.client.callTool({ name: 'get_component', arguments: { name: 'Button', include: ['source'] } });
      assert.match(button.structuredContent.source.code, /forwardRef/);
      assert.ok(session.stderr().includes(`from ${bundledRegistryPath}`), session.stderr());
    } finally {
      await session.close();
    }
  });

  test('SLANT_REGISTRY is used when --registry is not given', async () => {
    const session = await connect([], { SLANT_REGISTRY: bundledRegistryPath });
    try {
      const list = await session.client.callTool({ name: 'list_components', arguments: {} });
      assert.equal(list.structuredContent.count, registry.components.length);
    } finally {
      await session.close();
    }
  });

  describe('over http', () => {
    let server;
    let origin;
    const requests = [];
    before(async () => {
      // The data directory, served on loopback the way tutn.io/kit serves registry.json and r/.
      server = createServer(async (request, response) => {
        requests.push(request.url);
        const file = resolve(dataDir, `.${new URL(request.url, 'http://localhost').pathname.replace(/^\/kit/, '')}`);
        try {
          if (!file.startsWith(dataDir)) throw new Error('outside');
          const body = await readFile(file);
          response.writeHead(200, { 'content-type': 'application/json' }).end(body);
        } catch {
          response.writeHead(404).end();
        }
      });
      await new Promise(done => server.listen(0, '127.0.0.1', done));
      origin = `http://127.0.0.1:${server.address().port}`;
    });
    after(() => server?.close());

    test('items resolve relative to a registry URL', async () => {
      const session = await connect(['--registry', `${origin}/kit/registry.json`]);
      try {
        const button = await session.client.callTool({ name: 'get_component', arguments: { name: 'Button' } });
        assert.equal(button.structuredContent.name, 'Button');
        assert.ok(requests.includes('/kit/registry.json'));
        assert.ok(requests.includes(`/kit/${registry.components.find(component => component.name === 'Button').item}`));
        assert.doesNotMatch(session.stderr(), /bundled/);
      } finally {
        await session.close();
      }
    });

    test('a remote registry that fails falls back to the bundle with a warning', async () => {
      const session = await connect(['--registry', `${origin}/nowhere/registry.json`]);
      try {
        const themes = await session.client.callTool({ name: 'get_themes', arguments: {} });
        assert.equal(themes.structuredContent.count, registry.themes.length);
        assert.match(session.stderr(), /answered 404.*using the bundled registry/);
      } finally {
        await session.close();
      }
    });
  });
});

describe('stdio', () => {
  test('stdout carries only JSON-RPC messages', async () => {
    const child = spawn(process.execPath, [bin], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    child.stdout.on('data', chunk => {
      stdout += chunk;
    });
    const send = message => child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
    send({ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'raw', version: '0' } } });
    send({ method: 'notifications/initialized' });
    send({ id: 2, method: 'tools/list' });
    send({ id: 3, method: 'tools/call', params: { name: 'get_conventions', arguments: {} } });
    await new Promise((done, failed) => {
      const timer = setTimeout(() => failed(new Error(`no reply to every request: ${stdout}`)), 10_000);
      child.stdout.on('data', () => {
        if (stdout.split('\n').filter(Boolean).length >= 3) {
          clearTimeout(timer);
          done();
        }
      });
    });
    child.stdin.end();
    const messages = stdout.split('\n').filter(Boolean).map(line => JSON.parse(line));
    assert.ok(messages.every(message => message.jsonrpc === '2.0'));
    assert.equal(messages[0].result.serverInfo.name, 'slant');
    assert.equal(messages[1].result.tools.length, 7);
    assert.match(textOf(messages[2].result), /onValueChange/);
  });
});
