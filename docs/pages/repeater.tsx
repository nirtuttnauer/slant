import { useState } from 'react'
import { Field, Input, Repeater, Row, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

type Link = { label: string; url: string }

// Links on a post: a controlled list in a Field, at most four, each row a
// label and a URL. The line under it reads the value back.
function Demo() {
  const [links, setLinks] = useState<Link[]>([
    { label: 'Site', url: 'https://tutn.io' },
    { label: 'Slant', url: 'https://tutn.io/lab/slant' },
  ])
  return <Stack gap={14} style={{ maxWidth: 560 }}>
    <Field>
      <Field.Label>Links</Field.Label>
      <Repeater value={links} onValueChange={setLinks} newItem={() => ({ label: '', url: '' })}
        itemLabel={(link, index) => link.label || `Link ${index + 1}`} max={4} addLabel="Add link">
        {(link, row) => <Row gap={8}>
          <Input aria-label={`Label ${row.index + 1}`} value={link.label} placeholder="Label" style={{ flex: '1 1 7rem', width: 'auto' }}
            onChange={event => row.update({ ...link, label: event.target.value })} />
          <Input id={`${row.id}-url`} aria-label={`URL ${row.index + 1}`} type="url" value={link.url} placeholder="https://"
            style={{ flex: '2 1 11rem', width: 'auto' }} onChange={event => row.update({ ...link, url: event.target.value })} />
        </Row>}
      </Repeater>
      <Field.Description>Up to four. Drag a row by its grip, or press its arrows (Alt+Arrow keys on them move it too).</Field.Description>
    </Field>
    <Text variant="hint" role="status">{links.length ? `In order: ${links.map((link, index) => link.label || `Link ${index + 1}`).join(', ')}.` : 'No links.'}</Text>
  </Stack>
}

// Repeater: rows of fields you add, remove and reorder, between a minimum and a maximum.
const page: DocPage = {
  Demo,
  piece: pieceById('entry-editor'),
  usage: `import { Field, Input, Repeater, Row } from '@tutn/slant'

// Uncontrolled, in a Field: the label names the list. You render each row's
// fields from its item, and row.update writes them back.
<Field>
  <Field.Label>Links</Field.Label>
  <Repeater defaultValue={[{ label: 'Site', url: 'https://tutn.io' }]} newItem={() => ({ label: '', url: '' })}
    itemLabel={(link, index) => link.label || \`Link \${index + 1}\`} max={5}>
    {(link, row) => <Row gap={8}>
      <Input aria-label="Label" value={link.label} onChange={e => row.update({ ...link, label: e.target.value })} />
      <Input id={\`\${row.id}-url\`} aria-label="URL" value={link.url} onChange={e => row.update({ ...link, url: e.target.value })} />
    </Row>}
  </Repeater>
</Field>

// Controlled, with a stable key from your data, and at least one step.
const [steps, setSteps] = useState<Step[]>(recipe.steps)
<Repeater value={steps} onValueChange={setSteps} getKey={step => step.id} min={1}
  newItem={() => ({ id: crypto.randomUUID(), text: '' })} label="Steps" addLabel="Add step">
  {(step, row) => <Textarea aria-label={\`Step \${row.index + 1}\`} value={step.text} autosize
    onChange={e => row.update(current => ({ ...current, text: e.target.value }))} />}
</Repeater>

// Disabled or read-only: the list drops or disables its own buttons; pass
// the same state to your fields, which the list can't reach.
<Repeater value={links} newItem={blankLink} readOnly label="Links">
  {(link, row) => <Input readOnly aria-label={\`URL \${row.index + 1}\`} value={link.url} />}
</Repeater>`,
  components: ['Repeater'],
  props: [
    { name: 'RepeaterRow', type: '{ index; count; id; label; update(next | item => next); remove(); move(to) }', description: 'The second argument of children. `id` stays with the row while it moves: build the ids of the fields inside it from it. `label` is the row\'s name from itemLabel. `update` writes the row\'s item; `remove` and `move` do what the row\'s buttons do, limits, announcements and focus included.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref reach the root, the role="group" element around the rows and Add.' },
  ],
  keyboard: [
    { keys: 'Tab / Shift+Tab', does: 'moves through each row\'s fields, then its Move up, Move down and Remove buttons, row by row, then Add' },
    { keys: 'Enter / Space on Move up or Move down', does: 'moves the row one place; focus stays on the button, now in the moved row' },
    { keys: 'Alt+ArrowUp / Alt+ArrowDown on a move button', does: 'moves the row one place up or down' },
    { keys: 'Alt+Home / Alt+End on a move button', does: 'moves the row to the top or the bottom' },
    { keys: 'Enter / Space on Remove', does: 'removes the row; focus moves into the next row, or the previous one when it was the last, or to Add when none are left' },
    { keys: 'Enter / Space on Add', does: 'appends a row from newItem and focuses its first field' },
    { keys: 'Escape during a drag', does: 'puts the dragged row back where the drag began' },
  ],
  a11y: [
    'The root is a `role="group"`. Inside a Field, the field\'s label names it through `aria-labelledby` and its description and error describe it; outside one, `label` names it. The rows are an ordered list, so a screen reader reads each row\'s place ("2 of 3").',
    'Each row is a `role="group"` named by `itemLabel` ("Item 2" by default), and its buttons say whose they are: "Move Site up", "Move Site down", "Remove Site".',
    'Move up on the first row, Move down on the last and Remove at `min` are `aria-disabled`, not disabled, so focus stays on a button whose row has just moved to an end. Remove at `min` is described by `messages.minItems` ("At least 1"), and Add at `max` by `messages.maxItems` ("At most 5").',
    'Every change is announced politely: "Site added", "Site removed", "Site, moved to 1 of 3", and after Escape in a drag, "Site is back where it started".',
    'The grip is hidden from assistive technology: dragging is for pointers, and the move buttons are the keyboard\'s way to do the same.',
    'The Alt+Arrow keys belong to the move buttons, not the whole row, so a Select, Combobox or DatePicker in a row still opens on Alt+ArrowDown.',
  ],
  notes: <>
    <h3>Rows and keys</h3>
    <p>The value is your array, and each row renders its item through <code>children</code>. Without <code>getKey</code>, Repeater keeps its own id beside each item, moved with each move and dropped with each remove, so a row keeps its fields' state and focus as it moves; when a controlled value changes from outside, the ids are kept by position. With <code>getKey</code>, your key is React's key, and it must not change while the row lives. <code>row.id</code> is stable either way: use it as the prefix of ids inside the row, so an error summary can link to a field in it.</p>
    <h3>Limits</h3>
    <p>At <code>max</code> rows Add is unavailable and at <code>min</code> Remove is, both saying why in their description; <code>row.remove()</code> keeps to <code>min</code> too. A controlled value outside the limits is shown as it is.</p>
    <h3>Disabled and read-only</h3>
    <p><code>disabled</code> disables the list's own buttons and grip and marks the group <code>aria-disabled</code>; <code>readOnly</code> leaves out Add, the move and remove buttons and the grip. Either comes from a Field too. Repeater can't reach the fields you render, so pass the same state to them.</p>
    <h3>Dragging</h3>
    <p>A drag from the grip moves the row live, each time the pointer passes the middle of its neighbour, and the new place is announced when it ends. Escape during the drag puts the row back.</p>
  </>,
  related: ['key-value-editor', 'field', 'input', 'tag-input'],
}

export default page
