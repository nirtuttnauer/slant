import { useState, type CSSProperties } from 'react'
import { RadioGroup, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

type Layout = 'list' | 'board' | 'timeline'

const line: CSSProperties = { fill: 'var(--sl-line-strong)' }
const accent: CSSProperties = { fill: 'var(--sl-accent)' }

// A small drawing of each layout, for the cards' media. Decorative: the
// radio's name is the card's label.
function LayoutPicture({ layout }: { layout: Layout }) {
  return <svg viewBox="0 0 120 64" width="100%" aria-hidden="true" focusable="false" style={{ display: 'block' }}>
    {layout === 'list' && [0, 1, 2, 3].map(row => <g key={row}>
      <rect x="16" y={11 + row * 12} width="6" height="6" rx="1.5" style={row === 0 ? accent : line} />
      <rect x="28" y={12 + row * 12} width={72 - row * 10} height="4" rx="2" style={line} />
    </g>)}
    {layout === 'board' && [0, 1, 2].map(column => [0, 1, 2].slice(column).map(row =>
      <rect key={`${column}-${row}`} x={16 + column * 30} y={10 + (row - column) * 16} width="26" height="12" rx="2" style={column === 0 && row === 0 ? accent : line} />))}
    {layout === 'timeline' && [0, 1, 2].map(row =>
      <rect key={row} x={16 + row * 22} y={12 + row * 14} width="46" height="8" rx="2" style={row === 1 ? accent : line} />)}
  </svg>
}

const layouts = (['list', 'board', 'timeline'] as const).map(layout => ({
  value: layout,
  label: layout[0].toUpperCase() + layout.slice(1),
  media: <LayoutPicture layout={layout} />,
}))

const reviewers = [
  { value: 'anyone', label: 'Anyone on the team' },
  { value: 'owners', label: 'Code owners', description: 'From the CODEOWNERS file' },
  { value: 'two', label: 'Two approvals', description: 'On the Team plan', disabled: true },
]

// Choice cards with pictures, controlled, then plain radios, uncontrolled.
function Demo() {
  const [layout, setLayout] = useState('board')
  return <Stack gap={18}>
    <RadioGroup label="Layout" variant="card" orientation="horizontal" options={layouts} value={layout} onValueChange={setLayout} />
    <RadioGroup label="Reviewers" options={reviewers} defaultValue="owners" />
    <Text variant="hint">Showing the {layout} layout. The arrow keys move the choice and skip the disabled option; Tab enters each group at its chosen radio.</Text>
  </Stack>
}

// Radio group: native radios drawn as slanted pixels, or as cards.
const page: DocPage = {
  Demo,
  usage: `import { Field, RadioGroup } from '@tutn/slant'

const reviewers = [
  { value: 'anyone', label: 'Anyone on the team' },
  { value: 'owners', label: 'Code owners', description: 'From the CODEOWNERS file' },
]

// Controlled: value and onValueChange.
const [reviewer, setReviewer] = useState('owners')
<RadioGroup label="Reviewers" options={reviewers} value={reviewer} onValueChange={setReviewer} />

// Uncontrolled: it keeps its own choice from defaultValue, and a form submits
// it under name.
<RadioGroup label="Reviewers" options={reviewers} defaultValue="anyone" name="reviewers" />

// Cards, composed: an aside sits at the inline end (a price, say), and the
// chosen card shows a check.
<RadioGroup label="Plan" variant="card" defaultValue="studio" name="plan">
  <RadioGroup.Item value="solo" description="One workspace" aside="Free">Solo</RadioGroup.Item>
  <RadioGroup.Item value="studio" description="Unlimited workspaces" aside="$12/mo">Studio</RadioGroup.Item>
</RadioGroup>

// Choice cards: media on top, in equal columns across the row.
<RadioGroup label="Layout" variant="card" orientation="horizontal" value={layout} onValueChange={setLayout}
  options={[{ value: 'board', label: 'Board', media: <img src="/board.png" alt="" /> }, …]} />

// In a Field, the field's label names the group, and its description and error describe it.
<Field invalid={!plan} required>
  <Field.Label>Plan</Field.Label>
  <RadioGroup options={plans} value={plan} onValueChange={setPlan} />
  <Field.Error>Choose a plan.</Field.Error>
</Field>`,
  components: ['RadioGroup'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'Other attributes and the ref reach the radiogroup element.' },
    { name: 'RadioGroup.Item', type: 'value, children, description, aside, media, disabled', description: 'One radio, for the compound form; its options mirror the `options` entries. Its ref and other input attributes reach the native radio; className and style go on the <label> around it.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <p>The radios are native, so the browser does the keys: Tab enters the group at the chosen radio (the first, while none is chosen), the arrow keys move the choice and skip disabled radios, and Tab leaves the group.</p>
    <h3>Accessibility</h3>
    <p>The root is a <code>role="radiogroup"</code> named by <code>label</code>, or, inside a <a href="/lab/slant/docs/field">Field</a>, by the field's label through <code>aria-labelledby</code>, with the field's description and error in its <code>aria-describedby</code>. <code>required</code> and <code>invalid</code> become <code>aria-required</code> and <code>aria-invalid</code> on the group, and <code>required</code> also reaches the radios, so the form's own validation asks for a choice.</p>
    <p>Each radio's label alone names it; its description and aside describe it. Media is decorative unless it carries its own alt text, and it never changes the radio's name. Media shows on cards only.</p>
    <h3>Layout</h3>
    <p>A horizontal group of cards shares its row in equal columns that wrap below <code>--sl-radio-card-min</code> (10rem). The <a href="/lab/slant/docs/plan-picker">plan picker</a> is a radio group of cards. For a compact choice in a toolbar, use a <a href="/lab/slant/docs/segmented">segmented control</a>; for several choices at once, <a href="/lab/slant/docs/checkbox">checkboxes</a>.</p>
  </>,
}

export default page
