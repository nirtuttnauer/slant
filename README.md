# Slant

TUTN's slanted-pixel React UI kit: one set of `--sl-*` tokens, four themes (Sage, Moon, Ember, Paper), and components built around the slanted pixel. This repository holds the kit's source, metadata, documentation, recipes and development tools.

```sh
npm i @tutn/slant
```

```tsx
import '@tutn/slant/styles.css'
import { Slant, Button } from '@tutn/slant'

<Slant theme="moon"><Button variant="primary">Deploy</Button></Slant>
```

Live components and docs: https://tutn.io/lab/slant/docs.

## Layout

- `react/` — the `@tutn/slant` npm package (components, tokens, loaders).
- `mcp/` — the `@tutn/slant-mcp` stdio MCP server.
- `registry/` — the shared metadata (`shared/`) and the build/check scripts (`scripts/`), plus the generated hosted artifacts (`data/`).
- `docs/` — documentation modules, demo styles and the theme builder, rendered by the TUTN site and exercised by the kit stories.
- `recipes/` — the Lab recipes (kit pieces and loaders) with their SwiftUI twins.
- `.storybook/`, `stories/`, `vitest.config.ts` — standalone Storybook configuration and browser tests for the kit.
- `swift/` — TUTNKit, the SwiftUI twin.
- `skills/slant/` — the Claude Code skill for the kit.
- `types.ts` — shared Lab types.

## Develop

Requires Node.js 22 or newer. From the repository root:

```sh
npm ci
npm run check
npm test
npm run build
```

`check` type-checks the kit and verifies generated metadata. `test` runs the Node tests. `build` produces the React package's ESM, types and stylesheet in `react/dist/`, then regenerates the hosted registry in `registry/data/`. Use `npm run build:react` to build only the React package.

For the interactive component catalog and browser tests:

```sh
npx playwright install chromium
npm run storybook                 # http://localhost:6008
npm run test:slant:one             # current/default theme
npm run test:slant                 # Sage, Moon, Ember and Paper
npm run build-storybook           # storybook-static/
```

Set `SLANT_THEME=moon` when running `test:slant:one` to select a theme. To regenerate checked-in artifacts, use `build:tokens`, `build:props`, `build:registry` and `build:skills`. `check:swift` checks the SwiftUI twin on a host with the Swift toolchain.

## Portfolio boundary

The parent TUTN site consumes `react/src/` through a Vite alias, renders the docs modules in its own page shell, and serves `registry/data/` under `/kit/`. Its routes, page views, theme controls and CSS load-splitting adapters (`src/styles/slant-core.css` and `slant-components.css`) remain in the parent. They integrate the kit into the portfolio; the standalone kit build, catalog and tests do not depend on them. Component CSS and recipe/demo styles live here; runtime demo imagery is generated inline rather than loaded from portfolio assets.

This folder is prepared for extraction but is still a regular tracked directory, not a Git submodule. Creating an actual submodule requires a separate repository and its remote URL, then replacing the parent's tracked directory with a gitlink. The parent must retain its integration adapters and continue pointing them at the `slant/` checkout.

## Release

Bump the version in `package.json`, `react/package.json`, `mcp/package.json`, `mcp/server.json`, `registry/shared/kit.mjs` and `plugins/slant/.claude-plugin/plugin.json`, run `npm run build`, commit, then publish a GitHub release tagged `v<version>`. The Release workflow checks, tests and publishes both packages to npm with trusted publishing (no token in the repo).

## License

MIT
