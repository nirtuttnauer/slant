import { Badge, Button, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

function Demo() {
  return <Stack>
    <Text variant="title">Hello, Slant</Text>
    <Text muted>One stylesheet, one themed root, and every component shares the same tokens.</Text>
    <Row><Button variant="primary">Deploy</Button><Button>Secondary</Button><Badge tone="accent" pixel>v0.1</Badge></Row>
  </Stack>
}

// Getting started: install, load the stylesheet, wrap the tree in a root.
const page: DocPage = {
  Demo,
  usage: `// 1. Load the stylesheet once, anywhere above your app.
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
}`,
  notes: <>
    <p>Slant ships as ES modules with TypeScript types and a single stylesheet. React 18 or 19 is the only peer dependency; there is no icon library or CSS-in-JS runtime to add.</p>
    <p>Inside this repository the package is an npm workspace at <code>slant/react</code>. The site consumes its source through a Vite alias, so edits hot-reload; a published install uses the built <code>dist/</code> output instead, which <code>npm run build:slant</code> produces.</p>
    <p>Every component reads the <code>--sl-*</code> tokens of the nearest <code>.slant</code> root, so nesting roots themes a subtree. The <a href="/lab/slant/docs/theming">Theming</a> page covers the four themes, direction, density and how to add a theme; <a href="/lab/slant/docs/conventions">Conventions</a> covers what every component shares.</p>
    <p>The stylesheet sits in <code>@layer slant</code>, so any unlayered rule of yours overrides it. If your app resets elements globally (<code>button &#123; color: inherit &#125;</code>), put those resets in a layer declared first, <code>@layer base, slant;</code>, or they restyle Slant's controls too.</p>
    <p>No build step? The whole stylesheet is hosted at <a href="/kit/slant.css">/kit/slant.css</a>: link it, wrap your markup in <code>&lt;div class="slant" data-theme="moon"&gt;</code>, and use the <code>sl-*</code> classes the components render. The tokens are also served as <a href="/kit/tokens.json">/kit/tokens.json</a>.</p>
  </>,
}

export default page
