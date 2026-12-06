# @tutn/slant

Slant is TUTN's React UI kit: one set of `--sl-*` tokens, four themes, and a wide set of components built around the slanted pixel.

Docs and live components: https://tutn.io/lab/slant/docs. Source: https://github.com/nirtuttnauer/slant.

```bash
npm i @tutn/slant
```

Peer dependencies: `react` and `react-dom` 18.2 or newer (React 19 works too).

```tsx
import '@tutn/slant/styles.css'
import { Slant, Button } from '@tutn/slant'

<Slant theme="moon"><Button variant="primary">Deploy</Button></Slant>
```

Every component follows the same conventions (the `conventions` docs page):
- refs on every element;
- `value`/`defaultValue`/`onValueChange` and the other state-prop pairs, so each component works controlled or uncontrolled;
- `tone`, `variant` and `size` as the shared words;
- data arrays for uniform content and `X.Part` components for rich content.

The stylesheet sits in `@layer slant`, so any unlayered rule of yours overrides it. Keep your own element resets (`button { … }`) in a layer declared before it: `@layer base, slant;`.

## Develop

- `npm run build` from this package folder builds `dist/` (ESM, types, `slant.css`); from the repository root, use `npm run build:react`.
- `npm run check` from this package folder type-checks the package on its own.
- Colours use `color-mix()`, so the baseline is Chrome 111, Safari 16.2 and Firefox 113.
