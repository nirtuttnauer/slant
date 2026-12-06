import '../styles/docs-agents.css'
import { Badge, Button, Row, Slant, Switch, Text, type Tone } from '@tutn/slant'
import type { DocPage } from '../types'

const tones: Tone[] = ['neutral', 'accent', 'success', 'warning', 'danger']

// Three overrides, live: a nested root with its own accent and corners, a
// class on one button and a data-attribute rule for ghost buttons, and an
// element of your own that takes a tone. The CSS is slant/docs/styles/docs-agents.css.
function Demo() {
  return <div className="docs-style-grid">
    <Slant className="docs-style-frame docs-style-brand">
      <Text variant="label">Variables on a root</Text>
      <Row><Button variant="primary">Save</Button><Badge tone="accent" pixel>New</Badge></Row>
      <Switch defaultChecked aria-label="Sync" />
    </Slant>
    <div className="docs-style-frame">
      <Text variant="label">className and data attributes</Text>
      <Row><Button variant="primary" className="docs-style-pill">Checkout</Button><Button variant="ghost">Details</Button></Row>
    </div>
    <div className="docs-style-frame">
      <Text variant="label">data-tone on your element</Text>
      <ul className="docs-style-tones">{tones.map(tone => <li key={tone} data-tone={tone}>{tone}</li>)}</ul>
    </div>
  </div>
}

// The variables meant to be set, and the ones Slant works out from them.
const settable: [string, string][] = [
  ['--sl-bg, --sl-surface, --sl-surface-2, --sl-line, --sl-line-strong, --sl-text, --sl-muted', 'The theme\'s neutrals: backgrounds, hairlines and text.'],
  ['--sl-accent, --sl-accent-text, --sl-success, --sl-warning, --sl-danger', 'The accent, text on a solid fill, and the three states.'],
  ['--sl-radius-small, --sl-radius, --sl-radius-large', 'Corners: controls, then cards, then sheets and dialogs.'],
  ['--sl-shadow-sm, --sl-shadow-md, --sl-shadow-lg', 'Raised controls and cards, then menus, then dialogs.'],
  ['--sl-font-sans, --sl-font-mono', 'The two faces.'],
  ['--sl-space-*, --sl-font-size-*, --sl-duration-*, --sl-ease-*, --sl-z-*', 'The scales, the same in every theme.'],
  ['--sl-focus-ring-width, --sl-focus-ring-offset, --sl-disabled-opacity, --sl-radius-full', 'The focus ring\'s shape, how far disabled controls fade, and the pill radius.'],
  ['--sl-control-sm, --sl-control-md, --sl-control-lg', 'Control heights. Move them with density on a root, or data-density on any element inside one.'],
  ['--sl-slant', 'The slanted pixel\'s lean. Other transforms are added to it, so it must stay a transform function: skewX(0deg) stands the pixel upright, none breaks it.'],
]
const derived: [string, string][] = [
  ['--sl-accent-soft, --sl-success-soft, --sl-warning-soft, --sl-danger-soft', 'A tint of each colour over --sl-surface, mixed on every root.'],
  ['--sl-focus-ring', 'The outline, built from --sl-focus-ring-width and --sl-accent on every root.'],
  ['--sl-tone, --sl-tone-soft, --sl-tone-text', 'The element\'s tone, set from its data-tone.'],
  ['--sl-avatar-size, --sl-code-length, --sl-toast-life, --sl-switch-*, --sl-slider-to, --sl-pop-transform', 'Set by one component from its props (Avatar\'s size, CodeInput\'s length, a toast\'s lifetime) or for its own layout.'],
]

const Names = ({ names }: { names: string }) => <>{names.split(', ').map((name, index) => <span key={name}>{index > 0 && ', '}<code>{name}</code></span>)}</>

// Style: className and style on parts, tone, variant and size, which
// variables are meant to be set, and overriding in and around @layer slant.
const page: DocPage = {
  Demo,
  usage: `import { Button, Slant, Slider, Tabs } from '@tutn/slant'

// className and style go on each part's root element, after Slant's own class.
<Button className="checkout-button" variant="primary" size="lg">Pay</Button>
<Tabs defaultValue="files" className="task-tabs">
  <Tabs.List label="Task details" className="task-tabs-list">
    <Tabs.Tab value="files">Files</Tabs.Tab>
  </Tabs.List>
  <Tabs.Panel value="files" style={{ minHeight: 240 }}><FileList /></Tabs.Panel>
</Tabs>

// Slider is the exception: className and style dress the wrapper, and the
// ref and every other attribute reach the range input.
<Slider className="volume" label="Volume" ref={inputRef} data-testid="volume-input" />

// Meaning, emphasis and height are props, not classes.
<Button tone="danger" variant="ghost" size="sm">Remove</Button>

// Variables go on a root. A nested root restyles only its subtree.
<Slant className="brand" density="compact">
  <Settings />
</Slant>`,
  notes: <>
    <p>Slant is built to be restyled from outside: a class on any part, props for what a component means, variables for what a theme decides, and a cascade layer that lets your rules win. None of it needs a fork or <code>!important</code>.</p>

    <h3>className and style</h3>
    <p>Every component that renders an element takes <code>className</code> and <code>style</code>, along with any other attribute, and puts them on its root element. Your class is added after Slant's own (<code>sl-btn</code>, <code>sl-card</code>), so both apply. Compound parts are components too: <code>Tabs.List</code>, <code>Tabs.Tab</code>, <code>Tabs.Panel</code>, <code>Menu.Item</code> and <code>Menu.Group</code> each take their own. Where a component sets an inline style itself, such as Stack's <code>gap</code> or Avatar's size, yours is merged over it.</p>
    <p>A few components have more than one element that matters:</p>
    <ul>
      <li><strong>Slider</strong>: <code>className</code> and <code>style</code> go on the wrapper that holds the label, the readout and the track. The ref and every other attribute reach the range input.</li>
      <li><strong>Menu</strong>: the ref and attributes go on the wrapper. The trigger is <code>.sl-menu-trigger</code>, and the list renders in a portal at the end of the page as <code>.sl-menu-list</code>, with no class of yours, so select it by its own class.</li>
      <li><strong>Table</strong>: the ref and attributes go on the scrolling wrapper, <code>.sl-table</code>; the table inside is <code>.sl-table-inner</code>.</li>
      <li><strong>Switch</strong>: everything goes on the button. With a <code>name</code>, a hidden input follows it as a sibling while it is on.</li>
    </ul>
    <p>The data-array forms (<code>items</code>, <code>options</code>) build their parts for you, so those parts take no props. Reach them through your class on the root and Slant's class on the part, as in <code>.task-tabs .sl-tab</code>, or use the compound parts instead.</p>

    <h3>tone, variant and size</h3>
    <p>Before reaching for a class, check whether a prop says it. <code>tone</code> is what something means: <code>neutral</code>, <code>accent</code>, <code>success</code>, <code>warning</code> or <code>danger</code>. The component writes it as <code>data-tone</code>, and the stylesheet turns that into three variables: <code>--sl-tone</code> for text, marks and fills, <code>--sl-tone-soft</code> for a tinted background, and <code>--sl-tone-text</code> for text on a solid fill. Any element inside a root can carry <code>data-tone</code>, so your own components can share the tones, as the third frame above does.</p>
    <p><code>variant</code> is how loud it is: a primary, secondary or ghost button, a bar or pixel meter. It is written as <code>data-variant</code>. <code>size</code> is <code>sm</code>, <code>md</code> or <code>lg</code>, steps on the control-height scale (28, 34 and 40px at regular density), written as <code>data-size</code>. The root's <code>density</code> moves the whole scale: <code>compact</code> is 26, 32 and 38px, <code>comfortable</code> 32, 40 and 46px. Set <code>data-density</code> on any element inside a root to change one region.</p>

    <h3>Variables to set</h3>
    <p>These are the inputs. Set them on a <code>.slant</code> element, the root or a nested <code>&lt;Slant&gt;</code>, for the whole tree or one subtree. The <a href="/lab/slant/docs/tokens">Tokens</a> page lists every value, and the <a href="/lab/slant/docs/theme">Theme builder</a> writes a whole theme for you.</p>
    <div className="docs-twins-wrap" role="region" aria-label="Variables meant to be set" tabIndex={0}><table className="docs-twins docs-token-table docs-style-vars">
      <thead><tr><th>Variables</th><th>What they are</th></tr></thead>
      <tbody>{settable.map(([names, what]) => <tr key={names}><td><Names names={names} /></td><td>{what}</td></tr>)}</tbody>
    </table></div>

    <h3>Variables Slant works out</h3>
    <p>These are derived from the ones above, so don't set them directly. Change their inputs instead.</p>
    <div className="docs-twins-wrap" role="region" aria-label="Variables Slant derives" tabIndex={0}><table className="docs-twins docs-token-table docs-style-vars">
      <thead><tr><th>Variables</th><th>Where they come from</th></tr></thead>
      <tbody>{derived.map(([names, what]) => <tr key={names}><td><Names names={names} /></td><td>{what}</td></tr>)}</tbody>
    </table></div>
    <p>This is why the variables go on a root. The tints and the focus ring are mixed on each <code>.slant</code> element from the values it has there. Set <code>--sl-accent</code> on a plain <code>div</code> inside a root, and solid fills take the new colour while tints and focus rings keep the old one. Set it on a nested <code>&lt;Slant&gt;</code>, as the first frame above does, and everything follows.</p>

    <h3>Overrides and @layer slant</h3>
    <p>The whole stylesheet sits in <code>@layer slant</code>. A rule outside any layer wins over every rule inside one, whatever the specificity, so <code>.checkout-button</code> beats <code>.sl-btn[data-size="lg"]</code> without help. If your own styles live in layers, their order decides: a layer named after <code>slant</code> wins over it, and one named before loses. That is where element resets belong, or a rule such as <code>button &#123; color: inherit &#125;</code> restyles Slant's buttons too. The first rule that names a layer fixes its place, so put the order before Slant's stylesheet loads:</p>
    <pre className="docs-agents-code"><code>{`/* First, before Slant's stylesheet: resets under Slant, overrides over it. */
@layer base, slant, overrides;

@layer base {
  button { color: inherit; font: inherit; }
}

/* Unlayered: wins over @layer slant, whatever the specificity. */
.brand {
  --sl-accent: #6a46b8;
  --sl-radius: 18px;
  --sl-radius-small: 12px;
  --sl-font-sans: "Inter", system-ui, sans-serif;
}
.checkout-button { border-radius: var(--sl-radius-full); }

/* State and variants are attributes, so select on them. */
.sl-btn[data-variant="ghost"]:hover { text-decoration: underline; }
.task-tabs .sl-tab[aria-selected="true"] { font-weight: 600; }`}</code></pre>
    <p>Modifiers are data attributes and ARIA states, never extra class names: <code>[data-variant]</code>, <code>[data-tone]</code>, <code>[data-size]</code>, <code>[data-open]</code>, <code>[aria-checked="true"]</code>. Select on those for a state, rather than toggling classes of your own alongside Slant's.</p>
    <p>Never reach for <code>!important</code>; the layer makes it unnecessary. Slant uses it once, on purpose: under reduced motion it turns its own animations and transitions off with <code>!important</code>, and an important rule in a layer beats an unlayered one, so a host stylesheet can't turn them back on by accident.</p>
  </>,
}

export default page
