import { Button, Row, Segmented, Stack, Switch, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const periods = [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }] as const

// The same rules on three components: uncontrolled state, a semantic tone, and asChild.
function Demo() {
  return <Stack gap={14}>
    <Row>
      <Segmented options={periods} defaultValue="week" label="Period" />
      <Switch defaultChecked aria-label="Auto-save" />
    </Row>
    <Row>
      <Button tone="danger" variant="primary">Delete branch</Button>
      <Button asChild variant="ghost"><a href="/lab/slant/docs/getting-started">Getting started</a></Button>
    </Row>
    <Text variant="hint">Neither control is given state: each keeps its own from its default, and would report changes through onValueChange or onCheckedChange.</Text>
  </Stack>
}

// Conventions: the rulebook every Slant component follows, and every new one must.
const page: DocPage = {
  Demo,
  usage: `import { Button, Segmented, Switch, Tabs } from '@tutn/slant'

// State: value/defaultValue/onValueChange, checked/defaultChecked/onCheckedChange,
// open/defaultOpen/onOpenChange. Pass the value to control it, or a default to let
// the component keep its own.
<Segmented options={periods} value={period} onValueChange={setPeriod} label="Period" />
<Switch defaultChecked onCheckedChange={save} aria-label="Auto-save" />

// Words: tone is what it means, variant how loud it is, size how big.
<Button tone="danger" variant="primary" size="lg">Delete branch</Button>

// Composition: an array for uniform content, parts for rich content.
<Tabs items={items} label="Task details" />
<Tabs defaultValue="files">
  <Tabs.List label="Task details"><Tabs.Tab value="files">Files</Tabs.Tab></Tabs.List>
  <Tabs.Panel value="files"><FileList /></Tabs.Panel>
</Tabs>

// asChild: render the child element with the component's look and behaviour.
<Button asChild><a href="/docs">Docs</a></Button>

// Every DOM component forwards its ref, and takes className, style and
// any other attribute on its root element.
const ref = useRef<HTMLButtonElement>(null)
<Switch ref={ref} className="settings-switch" data-testid="autosave" />`,
  notes: <>
    <h3>Refs and attributes</h3>
    <p>Every component that renders an element forwards its ref to that element and passes <code>className</code>, <code>style</code> and every other attribute (<code>id</code>, <code>data-*</code>, <code>aria-*</code>, handlers) to it. Where the interesting element is not the outer one, the page says so: Slider's ref and attributes reach its range input.</p>

    <h3>State</h3>
    <p>Stateful components work both ways. Pass the value and a change handler to control them, or a default (or nothing) to let them keep their own. The names are fixed: <code>value</code>, <code>defaultValue</code> and <code>onValueChange</code> for the main value; <code>checked</code>, <code>defaultChecked</code> and <code>onCheckedChange</code> for on and off; <code>open</code>, <code>defaultOpen</code> and <code>onOpenChange</code> for anything that opens. Other state follows the same pattern: Table's <code>sort</code>, <code>defaultSort</code> and <code>onSortChange</code>; Calendar's <code>month</code>. Actions keep plain names: <code>onRun</code>, <code>onSelect</code>, <code>onDismiss</code>.</p>

    <h3>Words</h3>
    <ul>
      <li><code>tone</code> is semantic colour: <code>neutral</code>, <code>accent</code>, <code>success</code>, <code>warning</code> or <code>danger</code>. It is set once as <code>data-tone</code>, and the stylesheet turns it into <code>--sl-tone</code>, <code>--sl-tone-soft</code> and <code>--sl-tone-text</code>.</li>
      <li><code>variant</code> is emphasis or shape: a primary or ghost button, a bar or pixel meter.</li>
      <li><code>size</code> is <code>sm</code>, <code>md</code> or <code>lg</code>, steps on the control-height scale. A root's <code>density</code> moves the whole scale.</li>
      <li><code>label</code> is only ever the accessible name, a plain string. Visible text is <code>children</code>, <code>title</code> or a named slot.</li>
    </ul>

    <h3>Composition</h3>
    <p>Uniform content takes a data array (<code>items</code>, <code>options</code>, <code>columns</code>), which is short and hard to get wrong. Rich content takes compound parts, <code>Tabs.List</code>, <code>Menu.Item</code> and the like, which accept any children. Where both make sense, the array is shorthand for the parts. <code>asChild</code> swaps a component's element for its single child, so a Button can be a link or a router's Link without losing its look, focus ring or handlers.</p>

    <h3>Forms</h3>
    <p>Controls drawn with buttons rather than native inputs (Switch, Segmented, CodeInput, Calendar, Rating, ToggleGroup) render a hidden input when given a <code>name</code>, so they submit with a plain form. A Switch submits only while it is on, as a checkbox does. Controls built on a native input (Checkbox, RadioGroup, FileDrop, Slider) pass <code>name</code> to it, and their ref and attributes reach that input; <code>className</code> and <code>style</code> go on the visible wrapper.</p>

    <h3>Fields</h3>
    <p>A <a href="/lab/slant/docs/field">Field</a> wires a label, a description and an error to the control inside it, so you never pass ids by hand. Every form control reads it: the control takes the field's id (or keeps its own, which the label then follows), <code>aria-describedby</code> lists the description and, while the field is <code>invalid</code>, the error, and the field's <code>invalid</code>, <code>disabled</code>, <code>required</code> and <code>readOnly</code> reach the control. A prop set on the control itself wins. Group controls (CheckboxGroup, RadioGroup, Rating, ToggleGroup, ThemeSelector) are named by the field's label through <code>aria-labelledby</code>, and the items inside them leave the field alone.</p>

    <h3>On and off</h3>
    <p><code>checked</code> is for controls that are a checkbox underneath: Switch and Checkbox. A ToggleButton is a button that stays pressed, so its state is <code>pressed</code>, <code>defaultPressed</code> and <code>onPressedChange</code>, after the <code>aria-pressed</code> it sets, and a selectable Chip's is <code>selected</code>. Groups of either keep their values as an array: <code>value</code> is the list of pressed or checked items.</p>

    <h3>Data attributes</h3>
    <p>Modifiers are data attributes, never extra class names. Booleans are present or absent (<code>data-open=""</code>), and the stylesheet tests presence, so <code>[data-open]</code> works on any element Slant renders.</p>

    <h3>Strings and direction</h3>
    <p>Slant writes a few strings itself: "Dismiss", "Previous month", the command bar's hints. They come from the root's <code>messages</code>, so <code>&lt;Slant messages=&#123;&#123; dismiss: 'Fermer' &#125;&#125;&gt;</code> translates them; a prop such as <code>dismissLabel</code> still wins for one instance. <code>&lt;Slant dir="rtl"&gt;</code> mirrors the layout. The stylesheet uses logical properties throughout, and arrow keys swap left and right.</p>

    <h3>Overlays</h3>
    <p>Anything that opens over the page follows the same rules. Anchored layers (Menu, Popover, Tooltip, ContextMenu) render in a portal at the end of the body that carries the root's theme, direction and density, so no <code>overflow</code> or stacking context clips them; they flip to the other side when theirs lacks room and slide along it to stay in view. Modal layers (Dialog, Drawer) are native <code>&lt;dialog&gt;</code> elements opened with <code>showModal()</code>, in the browser's top layer with the rest of the page inert, and an anchored layer opened inside one renders inside it. Escape closes only the topmost layer, and closing puts focus back where it was before opening.</p>

    <h3>Styles</h3>
    <p>The whole stylesheet sits in <code>@layer slant</code>. Any rule of yours outside a layer wins over it, whatever its specificity, so overriding Slant never needs <code>!important</code>. The other side of that: keep your own element resets, such as <code>button &#123; color: inherit &#125;</code>, in a layer declared before Slant's (<code>@layer base, slant;</code>), or they restyle Slant's buttons too. Slant styles only its root and its own <code>sl-*</code> classes, never bare elements, and never the content you pass in.</p>

    <h3>New components</h3>
    <p>A new component follows all of the above, documents every prop with a JSDoc comment (the API tables on these pages are generated from them), and ships with a story whose play function exercises its keyboard behaviour and passes axe in every theme.</p>
  </>,
}

export default page
