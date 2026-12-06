import { FieldDiff, type FieldDiffField } from '@tutn/slant'
import type { DocPage } from '../types'

// A banner in the slanted-pixel style, drawn here so the demo needs no network.
const hero = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 72">
<rect width="160" height="72" rx="6" fill="#1d2f4a"/>
<g transform="skewX(-9)" fill="#f6c453"><rect x="34" y="22" width="12" height="12"/><rect x="52" y="22" width="12" height="12"/><rect x="70" y="22" width="12" height="12"/></g>
<g transform="skewX(-9)" fill="#8fd3a8"><rect x="44" y="40" width="12" height="12"/><rect x="62" y="40" width="12" height="12"/></g>
<rect x="104" y="28" width="36" height="6" rx="3" fill="#e9edf3"/><rect x="104" y="40" width="24" height="6" rx="3" fill="#9fb0c8"/>
</svg>`)}`

const fields: FieldDiffField[] = [
  { id: 'title', label: 'Title', before: 'Spring sale', after: 'Spring sale, 20% off' },
  { id: 'slug', label: 'Slug', before: 'spring', after: 'spring' },
  { id: 'discount', label: 'Discount (%)', before: 10, after: 20 },
  { id: 'featured', label: 'Featured', before: false, after: false },
  { id: 'hero', label: 'Hero image', after: <img src={hero} alt="Banner: yellow and green slanted pixels on navy" width={160} height={72} />, change: 'added' },
  { id: 'ends', label: 'Ends', before: 'Sunday, 6 April' },
]

// A product's draft against what is live, unchanged rows hidden to start with.
function Demo() {
  return <FieldDiff label="Changes to Spring sale" fields={fields} defaultHideUnchanged toggle />
}

// FieldDiff: two versions of a record, field by field.
const page: DocPage = {
  Demo,
  usage: `import { FieldDiff, type FieldDiffField } from '@tutn/slant'

// Strings, numbers and booleans are compared for you: a missing before is
// added, a missing after removed. Pass change for values that are elements.
const fields: FieldDiffField[] = [
  { id: 'title', label: 'Title', before: 'Spring sale', after: 'Spring sale, 20% off' },
  { id: 'slug', label: 'Slug', before: 'spring', after: 'spring' },
  { id: 'hero', label: 'Hero image', after: <img src={hero} alt="Hero" />, change: 'added' },
]

// Uncontrolled: a Switch above the table hides the unchanged rows.
<FieldDiff label="Changes to Spring sale" fields={fields} defaultHideUnchanged toggle />

// Controlled: you hold the state, say to keep it in the URL or drive it from
// your own control. Name the columns after the versions.
const [hide, setHide] = useState(true)
<FieldDiff label="Revision 12 against 14" fields={fields}
  hideUnchanged={hide} onHideUnchangedChange={setHide} toggle
  beforeLabel="Revision 12" afterLabel="Revision 14" />

// A heading you show names the table instead of the hidden caption.
<h3 id="changes">Changes to Spring sale</h3>
<FieldDiff aria-labelledby="changes" fields={fields} />`,
  components: ['FieldDiff'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, the ref and other attributes go on the root <div>; aria-label, aria-labelledby and aria-describedby go on the <table>.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'reaches the “Hide unchanged” Switch (with `toggle`), then anything focusable in the values' },
    { keys: 'Space / Enter', does: 'on the Switch, hides or shows the unchanged rows' },
  ],
  a11y: [
    'A real `<table>`: `label` is its caption, visually hidden, and each field is a row header (`th scope="row"`), so a screen reader reads a cell with its field and its column, “Title, After, Spring sale, 20% off”.',
    'What changed is a word in a Badge (`messages.diffAdded`, `diffRemoved`, `diffChanged`, `diffUnchanged`), never colour alone. The tinted value behind a changed side is a cue on top of that, its text at `--sl-text` so it keeps its contrast in Paper.',
    'A missing side shows a muted dash, hidden from screen readers, which hear `messages.noValue` (“Not set”) instead.',
    'The Switch is named by its visible “Hide unchanged” label (`messages.diffHideUnchanged`), and clicking the label flips it. With rows hidden, a line under the table says how many (`messages.diffHiddenFields`).',
    'Stacked in a narrow container, the column headers stay in the table for screen readers, and each cell shows its side’s label for sighted readers, hidden from screen readers so it isn’t read twice.',
  ],
  notes: <>
    <h3>What counts as a change</h3>
    <p>Without <code>change</code>, a field whose <code>before</code> is missing (<code>undefined</code> or <code>null</code>) was added, one whose <code>after</code> is missing was removed, and two strings, numbers or booleans compare with <code>Object.is</code>, so <code>NaN</code> equals itself and <code>0</code> and <code>-0</code> differ. Anything else, an element above all, counts as changed: pass <code>change</code> when you know better. An empty string is a value for the comparison but shows as missing. A boolean shows as <code>true</code> or <code>false</code>; pass your own text for anything friendlier.</p>
    <h3>Hiding unchanged rows</h3>
    <p><code>hideUnchanged</code>, <code>defaultHideUnchanged</code> and <code>onHideUnchangedChange</code> hold the state, and <code>toggle</code> adds the Switch that flips it. Without the Switch you can still drive it from your own control. With every row hidden or no fields at all, the table shows one row reading <code>messages.diffNoChanges</code>.</p>
    <h3>Layout</h3>
    <p>The root is a named size container: under 30rem each row stacks into a block, its field as the heading with the Badge beside it, then the before and after values under their labels. Values wrap anywhere, so a long slug or URL never widens the table; size images and other rich values yourself.</p>
  </>,
  related: ['diff-view', 'description-list', 'table', 'badge'],
}

export default page
