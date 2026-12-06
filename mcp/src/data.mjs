// Loads the Slant registry the MCP server answers from: registry.json, and the
// component and recipe items beside it (r/<Name>.json, r/recipes/<slug>.json).
// The location is a file path, a file: URL or an http(s) URL, and items
// resolve relative to it. Each file is read once and cached. When a remote
// registry or item fails to load, a warning goes to stderr and the copy
// bundled in ../data answers instead. Nothing here writes to stdout, which
// carries the MCP protocol.
//
//   const data = await loadSlantData({ registry: 'https://tutn.io/kit/registry.json' })
//   const button = await data.item(data.registry.components[0])
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const bundledRegistry = new URL('../data/registry.json', import.meta.url);

const timeout = 10_000;
const isRemote = url => url.protocol === 'https:' || url.protocol === 'http:';
const stderr = message => process.stderr.write(`slant-mcp: ${message}\n`);

// A path, file: URL or http(s) URL, as a URL.
export function registryUrl(location) {
  if (location instanceof URL) return location;
  if (/^(https?|file):\/\//i.test(location)) return new URL(location);
  return pathToFileURL(resolve(location));
}

// Where a URL points, for messages: the path for a file, the URL otherwise.
export const describeLocation = url => url.protocol === 'file:' ? fileURLToPath(url) : url.href;

async function readJson(url) {
  if (!isRemote(url)) return JSON.parse(await readFile(url, 'utf8'));
  const response = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error(`${url.href} answered ${response.status}`);
  return response.json();
}

// One registry location: reads files relative to it, once each.
function source(url) {
  const cache = new Map();
  return {
    url,
    remote: isRemote(url),
    read(path = '') {
      const target = path ? new URL(path, url) : url;
      if (!cache.has(target.href)) {
        const pending = readJson(target);
        // A failed read is not cached, so the next call tries again.
        pending.catch(() => cache.delete(target.href));
        cache.set(target.href, pending);
      }
      return cache.get(target.href);
    },
  };
}

// The bundle, with a message that says how to make it when it is missing.
async function readBundle(bundle) {
  try {
    return await bundle.read();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    throw new Error(`the bundled registry ${describeLocation(bundle.url)} is missing; run npm run build:registry in the repository, or pass --registry.`);
  }
}

function checkRegistry(value, url) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.components)) {
    throw new Error(`${describeLocation(url)} is not a Slant registry (no components list)`);
  }
  return value;
}

// The registry and its items, from `registry` (a path or URL) or the bundle.
export async function loadSlantData({ registry, warn = stderr } = {}) {
  const bundle = source(bundledRegistry);
  let primary = registry ? source(registryUrl(registry)) : bundle;
  let value;
  try {
    value = checkRegistry(await (primary === bundle ? readBundle(bundle) : primary.read()), primary.url);
  } catch (error) {
    if (!primary.remote) throw error;
    warn(`could not load ${primary.url.href} (${error.message}); using the bundled registry instead.`);
    primary = bundle;
    value = checkRegistry(await readBundle(bundle), bundle.url);
  }

  // A remote item that fails comes from the bundle, which has the same layout.
  async function read(path) {
    try {
      return await primary.read(path);
    } catch (error) {
      if (!primary.remote) throw new Error(`could not read ${path} next to ${describeLocation(primary.url)}: ${error.message}`);
      warn(`could not load ${new URL(path, primary.url).href} (${error.message}); using the bundled copy.`);
      return bundle.read(path);
    }
  }

  const item = component => read(component.item ?? `r/${component.name}.json`);
  const recipe = entry => read(entry.item ?? `r/recipes/${entry.slug}.json`);

  return {
    registry: value,
    location: describeLocation(primary.url),
    bundled: primary === bundle,
    item,
    recipe,
    // Every component's item, by name. One that fails to load is left out.
    async items() {
      const loaded = await Promise.all(value.components.map(component => item(component).then(
        result => [component.name, result],
        error => {
          warn(error.message);
          return undefined;
        },
      )));
      return Object.fromEntries(loaded.filter(Boolean));
    },
  };
}
