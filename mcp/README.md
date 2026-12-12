# @tutn/slant-mcp

An MCP server for Slant, TUTN's slanted-pixel React UI kit (`@tutn/slant`). It gives a coding agent the kit as data: every component with its props, usage, keyboard and accessibility notes and source, the conventions, the tokens, the themes, and the Lab recipes with their SwiftUI twins.

It runs locally on stdio and needs no account or key. It answers from a registry: the copy bundled in `data/`, or the hosted one at `https://tutn.io/kit/registry.json`.

Docs: https://tutn.io/lab/slant/docs/mcp. Server card: https://tutn.io/.well-known/mcp/server.json.

## Install

Node 22 or later. Every client below runs the server with `npx`, so there is nothing to clone.

**Claude Code**

```bash
claude mcp add slant -- npx -y @tutn/slant-mcp
```

**Claude Desktop**: `claude_desktop_config.json`

```json
{ "mcpServers": { "slant": { "command": "npx", "args": ["-y", "@tutn/slant-mcp"] } } }
```

**Cursor**: `.cursor/mcp.json`

```json
{ "mcpServers": { "slant": { "command": "npx", "args": ["-y", "@tutn/slant-mcp"] } } }
```

**VS Code**: `.vscode/mcp.json`

```json
{ "servers": { "slant": { "type": "stdio", "command": "npx", "args": ["-y", "@tutn/slant-mcp"] } } }
```

Add `"--registry", "https://tutn.io/kit/registry.json"` to `args` (or `--registry https://tutn.io/kit/registry.json` after the Claude Code command) to answer from the hosted registry, which follows the site, instead of the copy bundled with the package.

**Claude Desktop extension**: `npm run build:mcpb -w @tutn/slant-mcp` builds `mcp/dist/slant-mcp.mcpb`, an [MCP Bundle](https://github.com/modelcontextprotocol/mcpb) with its dependencies inside. Double-click it to install the server in Claude Desktop, which asks for an optional registry URL. CI builds it on every pull request and keeps it as a build artifact.

**From a checkout**: after `npm ci` at the root of https://github.com/nirtuttnauer/slant, point the client at `node /path/to/slant/mcp/bin/slant-mcp.mjs` instead of `npx -y @tutn/slant-mcp`.

## Flags

| Flag | Does |
|---|---|
| `--registry <url\|path>` | The `registry.json` to answer from. Items load relative to it (`r/<Name>.json`, `r/recipes/<slug>.json`). |
| `-h`, `--help` | Prints the usage. |
| `-v`, `--version` | Prints the version. |

Without `--registry`, the server reads the `SLANT_REGISTRY` environment variable, then the bundled `data/registry.json`. If a remote registry or item fails to load, it warns on stderr and answers from the bundle. Stdout carries only protocol messages.

## Tools

Every tool is read-only. Each returns compact Markdown for the agent to read, and the same facts as `structuredContent`. An unknown name returns an error with the nearest names.

| Tool | Input | Returns |
|---|---|---|
| `list_components` | `group?` | Every component with its group, exports, one-line description and docs page. |
| `get_component` | `name`, `include?` | One component in full: import, description, docs notes, props tables, usage, keyboard and accessibility, related components, classes and tokens, source. `name` takes any export in any case (`useToast` finds Toast). `include` picks from `docs`, `props`, `usage`, `accessibility`, `related`, `styling` and `source`. |
| `search` | `query`, `limit?` | Ranked matches across components, props, docs pages, recipes and tokens, each with the call that reads it in full. |
| `get_conventions` | | The rules every component follows: refs, `value`/`onValueChange` and the other state pairs, `tone`/`variant`/`size`, composition, `asChild`, forms, `@layer slant`. |
| `get_tokens` | `theme?`, `category?` | The `--sl-*` variables with their values per theme or density. |
| `get_themes` | | The themes' colours, radii and shadows, a `.slant[data-theme="<id>"]` block to start your own, and the theme builder link. |
| `get_recipe` | `name?`, `source?` | One Lab recipe (by slug, id, title or Swift name) with its notes and React or SwiftUI source (`source`: `react`, `swift`, `both` or `none`). Without a name, every recipe with its SwiftUI twin. |

## Data

Everything the server says comes from the registry, which `slant/registry/scripts/build_slant_registry.mjs` generates from the kit's own sources: the component and docs registries, the props tables, the token JSON, the docs pages and the component files. From the repository root:

```bash
npm run build:registry   # writes slant/registry/data/ and slant/mcp/data/
npm run check:registry   # fails when either is out of date
```

`data/` is a byte-for-byte copy of `slant/registry/data/registry.json` and `slant/registry/data/r/`, so the bundle and the hosted registry always agree. Vite serves the hosted assets at `/kit/` in development and copies them into the production build. Do not edit them by hand.

## Develop

```bash
npm test -w @tutn/slant-mcp   # or npm run test:mcp from the root
```

The tests start `bin/slant-mcp.mjs` on stdio and call every tool through the SDK client. They also keep the server card (`slant/mcp/server.json`, hosted at `/.well-known/mcp/server.json`) equal to `tools/list`. They never leave the machine: the remote-registry tests serve `data/` on 127.0.0.1.
