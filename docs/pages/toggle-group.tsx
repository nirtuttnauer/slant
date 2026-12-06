import { useState } from 'react'
import { GridIcon, ListIcon, Row, Stack, Text, ToggleButton, ToggleGroup } from '@tutn/slant'
import type { DocPage } from '../types'

const marks = [{ value: 'bold', label: 'Bold' }, { value: 'italic', label: 'Italic' }, { value: 'underline', label: 'Underline' }] as const
const views = [
  { value: 'list', label: 'List' },
  { value: 'board', label: 'Board' },
  { value: 'timeline', label: 'Timeline', disabled: true },
  { value: 'calendar', label: 'Calendar' },
] as const

// A multiple group from items, a single one from icon children, and a spaced
// single group with a disabled item, each value read back below.
function Demo() {
  const [style, setStyle] = useState<string[]>(['bold'])
  const [view, setView] = useState<string[]>(['board'])
  return <Stack gap={14}>
    <Row>
      <ToggleGroup type="multiple" items={marks} value={style} onValueChange={setStyle} label="Text style" size="sm" />
      <ToggleGroup defaultValue={['list']} label="Layout" size="sm">
        <ToggleButton value="list" icon aria-label="List"><ListIcon size={14} /></ToggleButton>
        <ToggleButton value="grid" icon aria-label="Grid"><GridIcon size={14} /></ToggleButton>
      </ToggleGroup>
    </Row>
    <Row><ToggleGroup items={views} value={view} onValueChange={setView} label="View" size="sm" variant="ghost" attached={false} /></Row>
    <Text variant="hint">
      Style: {style.length ? style.join(', ') : 'plain'}. View: {view[0] ?? 'none'}. Each group is one tab stop; the arrow keys move
      between its items without pressing them and skip Timeline, which is disabled. Space and Enter press.
    </Text>
  </Stack>
}

// Toggle group: toggle buttons for one choice or several, with one tab stop.
const page: DocPage = {
  Demo,
  usage: `import { ToggleButton, ToggleGroup } from '@tutn/slant'

// The value is always an array, in the items' order.
const marks = [{ value: 'bold', label: 'Bold' }, { value: 'italic', label: 'Italic' }] as const
const [style, setStyle] = useState<string[]>(['bold'])
<ToggleGroup type="multiple" items={marks} value={style} onValueChange={setStyle} label="Text style" />

// Single (the default) keeps at most one pressed; pressing it again empties the value.
// Children instead of items, here for icons; uncontrolled from defaultValue.
<ToggleGroup defaultValue={['list']} label="Layout">
  <ToggleButton value="list" icon aria-label="List"><ListIcon /></ToggleButton>
  <ToggleButton value="grid" icon aria-label="Grid"><GridIcon /></ToggleButton>
</ToggleGroup>

// Spaced instead of one bar, or a column, where Up and Down move.
<ToggleGroup items={views} label="View" variant="ghost" attached={false} />
<ToggleGroup items={marks} label="Text style" orientation="vertical" />

// In a form: one hidden input per pressed value. In a Field, the label names the group.
<Field>
  <Field.Label>Labels</Field.Label>
  <ToggleGroup type="multiple" items={labels} name="labels" attached={false} />
</Field>
// new FormData(form).getAll('labels') → ['bug', 'docs']`,
  components: ['ToggleGroup'],
  props: [
    { name: 'items[]', type: '{ value, label, aria-label?, disabled? }', description: 'One ToggleButton per entry. `label` is the visible content; give `aria-label` when it is only an icon.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, aria-* and handlers go on the role="group" div, and so does the ref. Your onKeyDown runs first: call preventDefault in it to keep the arrows from moving focus.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves into the group, to its first pressed item (else the first enabled one), and on out of it: the group is one tab stop' },
    { keys: '← / →', does: 'move focus to the previous or next item without pressing it; they wrap at the ends, skip disabled items and swap under right-to-left text' },
    { keys: '↑ / ↓', does: 'do the same in a column (`orientation="vertical"`)' },
    { keys: 'Home / End', does: 'jump to the first or last enabled item' },
    { keys: 'Space / Enter', does: 'press or release the focused item' },
  ],
  a11y: [
    'A `role="group"` named by `label`, or inside a Field by the field\'s label through `aria-labelledby`, with its description and error in `aria-describedby`. Each item is a native button with `aria-pressed`.',
    'One tab stop, a roving `tabIndex`. While focus is inside, the tab stop follows it, so Tab and Shift+Tab leave from where you are; once focus has left, it goes back to the pressed item.',
    'The arrows only move focus, so a screen reader user hears each item before pressing one.',
    'Name icon-only items: `aria-label` on the entry in `items`, or on the ToggleButton child.',
    'It is not a radio group: even `type="single"` can be emptied, and each item reads as a toggle button. For a choice that always has an answer, use Segmented, a `radiogroup`.',
    'Disabled items keep their place and the arrows pass over them. A disabled group leaves no tab stop and submits nothing.',
  ],
  notes: <>
    <h3>Single or multiple</h3>
    <p>The value is the pressed items' values, in the items' document order rather than the order they were pressed in. <code>type="single"</code>, the default, keeps at most one: pressing another replaces it, and pressing the pressed one empties the array. <code>type="multiple"</code> toggles each item on its own. For a choice that must always have exactly one answer, use <a href="/lab/slant/docs/segmented">Segmented</a>.</p>
    <h3>Look</h3>
    <p>The items join into one bar with shared borders, as in an attached <a href="/lab/slant/docs/button-group">ButtonGroup</a>, unless <code>attached={'{false}'}</code>: then they sit apart and wrap. They take the group's <code>size</code> and <code>variant</code> (secondary unless you set one), and any item can set its own. A pressed item shows Segmented's raised surface and inset hairline, or fills with its tone in a primary group.</p>
    <h3>Forms</h3>
    <p>With a <code>name</code>, the group renders one hidden input per pressed value, so <code>FormData.getAll(name)</code> returns the array; <code>form</code> ties them to a form elsewhere on the page. Inside a <a href="/lab/slant/docs/field">Field</a>, the field's label names the group, and its description and error describe it.</p>
  </>,
  related: ['toggle-button', 'segmented', 'button-group', 'checkbox-group'],
}

export default page
