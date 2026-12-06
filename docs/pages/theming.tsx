import { Badge, Button, Card, Row, Slant, Text, themes } from '@tutn/slant'
import type { DocPage } from '../types'

// Four nested roots side by side: each re-themes its own subtree.
function Demo() {
  return <div className="docs-grid">
    {themes.map(theme => <Slant key={theme.id} theme={theme.id}>
      <Card title={theme.name}>
        <Row><Button variant="primary">Primary</Button><Badge tone="accent" pixel>New</Badge></Row>
        <Text muted style={{ marginTop: 10 }}>{theme.dark ? 'Dark' : 'Light'} · radius {theme.id === 'ember' ? '4px' : theme.id === 'moon' ? '14px' : theme.id === 'paper' ? '12px' : '10px'}</Text>
      </Card>
    </Slant>)}
  </div>
}

// Theming: the root, the themes, switching, nesting, direction, density,
// strings, and adding your own theme.
const page: DocPage = {
  Demo,
  usage: `import { Slant, themes } from '@tutn/slant'

// The theme is a data attribute on the root; a nested root with a theme
// re-themes its subtree, and one without keeps its parent's.
<Slant theme="moon">
  <Dashboard />
  <Slant theme="paper"><Invoice /></Slant>
</Slant>

// Direction, density and Slant's own strings, for everything inside.
<Slant theme="paper" dir="rtl" density="comfortable" messages={{ dismiss: 'סגירה' }}>
  <App />
</Slant>

// \`themes\` lists the built-in themes for a switcher: id, name, accent, bg, dark.
themes.map(theme => theme.id) // ['sage', 'moon', 'ember', 'paper']`,
  components: ['Slant'],
  notes: <>
    <p>A theme is nothing more than a set of <code>--sl-*</code> values on <code>.slant[data-theme]</code>: colours, the three corner radii, three shadows, and the <code>color-scheme</code> that native scrollbars and form controls follow. Sage is the base; Moon rounds corners to 14px, Ember squares them to 4px, and Paper is the light theme, with its own state colours and lighter shadows.</p>
    <p>The root also hands its settings to everything inside through React context. A nested root inherits <code>theme</code>, <code>dir</code> and <code>density</code> unless it sets its own, and its <code>messages</code> are merged over its parent's. Overlays such as Menu render at the end of the page, outside your tree, in a host that carries the same theme, direction and density, so they look like they belong where they opened.</p>
    <p>The outermost root also renders two hidden live regions, one polite and one assertive. Components that announce something, a toast or a sort order, speak through them, so the announcement doesn't depend on the component's own markup appearing.</p>
    <p>To add a theme, declare its tokens in your own stylesheet and set the attribute yourself (the <code>theme</code> prop is typed to the built-in ids). Slant's rules are in <code>@layer slant</code>, so yours win without extra specificity:</p>
    <pre><code>{`.slant[data-theme="forest"] {
  color-scheme: dark;
  --sl-bg: #0f1a0c; --sl-surface: #162412; --sl-surface-2: #1e3019;
  --sl-line: #2a4023; --sl-line-strong: #3b5632;
  --sl-text: #eef5ea; --sl-muted: #9fb598;
  --sl-accent: #7cc26a; --sl-accent-text: #0f1a0c;
  --sl-radius: 8px; --sl-radius-small: 4px; --sl-radius-large: 12px;
}`}</code></pre>
    <p>Fonts follow the same rule: set <code>--sl-font-sans</code> and <code>--sl-font-mono</code> on the root to use your own faces. The <a href="/lab/slant/docs/tokens">Tokens</a> page lists every variable, and <a href="/lab/slant/docs/conventions">Conventions</a> covers what every component shares.</p>
  </>,
}

export default page
