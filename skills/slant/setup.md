# Set up Slant

Add Slant to a project, load the stylesheet, and render your first component. Docs: [Getting started](https://tutn.io/lab/slant/docs/getting-started).

## Install

`@tutn/slant` 0.19.1, MIT. Peer dependencies: `react` ^18.2.0 || ^19.0.0, `react-dom` ^18.2.0 || ^19.0.0.

```bash
npm i @tutn/slant
```

## Load the stylesheet and add a root

```tsx
// 1. Load the stylesheet once, anywhere above your app.
import '@tutn/slant/styles.css'
import { Slant, Button, Stack, Text } from '@tutn/slant'

// 2. Wrap your tree in a themed root. Sage is the default theme.
export function App() {
  return <Slant theme="sage">
    <Stack>
      <Text variant="title">Hello, Slant</Text>
      <Button variant="primary">Deploy</Button>
    </Stack>
  </Slant>
}
```

`<Slant>` takes `theme`, `dir`, `density`, `messages` and `as`; see [theming.md](theming.md#the-root).

## From the Getting started page

Slant ships as ES modules with TypeScript types and a single stylesheet. React 18 or 19 is the only peer dependency; there is no icon library or CSS-in-JS runtime to add.

Inside this repository the package is an npm workspace at `slant/react`. The site consumes its source through a Vite alias, so edits hot-reload; a published install uses the built `dist/` output instead, which `npm run build:slant` produces.

Every component reads the `--sl-*` tokens of the nearest `.slant` root, so nesting roots themes a subtree. The [Theming](https://tutn.io/lab/slant/docs/theming) page covers the four themes, direction, density and how to add a theme; [Conventions](https://tutn.io/lab/slant/docs/conventions) covers what every component shares.

The stylesheet sits in `@layer slant`, so any unlayered rule of yours overrides it. If your app resets elements globally (`button { color: inherit }`), put those resets in a layer declared first, `@layer base, slant;`, or they restyle Slant's controls too.

No build step? The whole stylesheet is hosted at [/kit/slant.css](https://tutn.io/kit/slant.css): link it, wrap your markup in `<div class="slant" data-theme="moon">`, and use the `sl-*` classes the components render. The tokens are also served as [/kit/tokens.json](https://tutn.io/kit/tokens.json).

## CSS layers

Keep your own element resets in a layer declared before Slant's, so they cannot restyle its controls; unlayered rules of yours still win over Slant without `!important`.

```css
@layer base, slant;

@layer base {
  button { color: inherit; }
}
```

## No build step: the hosted stylesheet

Link [https://tutn.io/kit/slant.css](https://tutn.io/kit/slant.css), wrap the markup in a `.slant` root with a `data-theme`, and use the `sl-*` classes the components render (`sl-btn` and `sl-badge`, …); each component file lists its classes. Modifiers are `data-*` attributes, such as `data-variant` and `data-tone`.

```html
<link rel="stylesheet" href="https://tutn.io/kit/slant.css">

<div class="slant" data-theme="moon">
  …
</div>
```

The tokens as JSON: [https://tutn.io/kit/tokens.json](https://tutn.io/kit/tokens.json).

## Next

- [SKILL.md](SKILL.md): the rules and the component index.
- [theming.md](theming.md): the themes, every token, and adding your own theme.
- [Conventions](https://tutn.io/lab/slant/docs/conventions): what every component shares.
