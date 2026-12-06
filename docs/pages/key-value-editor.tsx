import { useState, type FormEvent } from 'react'
import { Button, Field, KeyValueEditor, Row, Stack, Text, type KeyValuePair } from '@tutn/slant'
import type { DocPage } from '../types'

const envName = /^[A-Z_][A-Z0-9_]*$/

// Environment variables in a form: typed values, an extra rule for the keys,
// and Save reads back what the form submits under the editor's name.
function Demo() {
  const [env, setEnv] = useState<KeyValuePair[]>([
    { key: 'NODE_ENV', value: 'production', type: 'text' },
    { key: 'PORT', value: '8080', type: 'number' },
    { key: 'DEBUG', value: 'false', type: 'boolean' },
  ])
  const [saved, setSaved] = useState<string | null>(null)
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaved(String(new FormData(event.currentTarget).get('env')))
  }
  return <Stack as="form" gap={14} style={{ maxWidth: 640 }} onSubmit={save}>
    <Field>
      <Field.Label>Environment</Field.Label>
      <KeyValueEditor value={env} onValueChange={setEnv} name="env" types={['text', 'number', 'boolean', 'json']} keyPlaceholder="NAME"
        validateKey={key => envName.test(key) ? null : 'Use capitals, digits and underscores'} max={8} addLabel="Add variable" />
      <Field.Description>Keys must be unique. Each value's type decides how it is checked and submitted.</Field.Description>
    </Field>
    <Row justify="between" wrap>
      <Text variant="hint" role="status">{saved && `Submitted: ${saved}`}</Text>
      <Button type="submit" size="sm">Save</Button>
    </Row>
  </Stack>
}

// Key-value editor: keys and values in rows, with unique keys and an optional type for each value.
const page: DocPage = {
  Demo,
  usage: `import { Field, KeyValueEditor } from '@tutn/slant'

// Uncontrolled, in a Field, submitted as a JSON object: {"NODE_ENV":"production"}.
<Field>
  <Field.Label>Environment</Field.Label>
  <KeyValueEditor defaultValue={[{ key: 'NODE_ENV', value: 'production' }]} name="env" />
</Field>

// Controlled, with typed values: each row gets a type Select, and the
// submitted object holds numbers, booleans and parsed JSON.
const [settings, setSettings] = useState<KeyValuePair[]>([{ key: 'retries', value: '3', type: 'number' }])
<KeyValueEditor label="Settings" value={settings} onValueChange={setSettings} types={['text', 'number', 'boolean', 'json']} />

// Headers: keys compared without case, and a rule of your own.
<KeyValueEditor label="Headers" caseSensitive={false} keyLabel="Header" keyPlaceholder="Accept"
  validateKey={key => /^[\\w-]+$/.test(key) ? null : 'Letters, digits and hyphens only'} max={20} />`,
  components: ['KeyValueEditor'],
  props: [
    { name: 'KeyValuePair', type: "{ key: string; value: string; type?: KeyValueType }", description: 'One row. `value` is the text as typed, whatever the type ("8080", "true", \'{"a":1}\'). A pair without a type, or with one the editor doesn\'t offer, takes the first of `types`.' },
    { name: 'KeyValueType', type: "'text' | 'number' | 'boolean' | 'json'", description: 'A value\'s type: an Input; an Input with a decimal keyboard, checked as a finite number; a Switch ("true" or "false"); a monospace Textarea that grows with its content, checked with JSON.parse.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref reach the root, Repeater\'s role="group" element.' },
  ],
  keyboard: [
    { keys: 'Tab / Shift+Tab', does: 'moves through each row\'s key, type and value, then its Move up, Move down and Remove buttons, row by row, then Add' },
    { keys: 'Space on a boolean value', does: 'switches it between true and false' },
    { keys: 'Alt+ArrowUp / Alt+ArrowDown on a move button', does: 'moves the row one place up or down; Enter or Space on the button does the same' },
    { keys: 'Alt+Home / Alt+End on a move button', does: 'moves the row to the top or the bottom' },
    { keys: 'Enter / Space on Remove', does: 'removes the row; focus moves into the next row, or the previous one, or to Add' },
    { keys: 'Enter / Space on Add', does: 'appends an empty row and focuses its key' },
  ],
  a11y: [
    'The root is Repeater\'s `role="group"`, named by a Field\'s label through `aria-labelledby` (or by `label`), and described by the field\'s description and error. Each row is a group named by its key, or "Item 2" while the key is empty.',
    'Each cell is named for its column and row through `messages.keyValueCell`: "Key 2", "Type 2", "Value 2", with `keyLabel` and `valueLabel` as the column names. The column heads over the rows show the same names and are hidden from assistive technology.',
    'An error shows under its cell, whose `aria-describedby` names it, and the cell takes `aria-invalid`. A duplicate key shows at once, in every row that uses it; an empty key beside a value, a value that doesn\'t parse, and `validateKey`\'s refusals show once the cell (for an empty key, either cell of the row) has lost focus.',
    'A boolean value is a Switch; read-only, it keeps its state and says so with `aria-readonly`.',
  ],
  notes: <>
    <h3>Types</h3>
    <p>With one type (<code>['text']</code> by default) there is no type column. With several, each row gets a Select, a new row takes the first type, and changing a row's type converts its value where it can: to boolean, "true" stays and anything else becomes "false"; to number or JSON, a value that parses stays; otherwise it is cleared. Text keeps any value.</p>
    <h3>Checks</h3>
    <p>Keys must be unique: a key used more than once marks every row using it, compared without the spaces around it, and without case when <code>caseSensitive</code> is false. A key that's empty while its row has a value needs one, a number must be finite and JSON must parse, and <code>validateKey</code> adds a rule of yours. Rows with neither key nor value are never errors. The errors don't block anything themselves: check the pairs before you save them.</p>
    <h3>Forms</h3>
    <p>With a <code>name</code>, a hidden input carries the pairs as one JSON object: rows with a key, values parsed by type (a value that doesn't parse goes as its text), and the last of duplicate keys winning. With no pairs it is <code>{'{}'}</code>, so the server can always parse it. The cells themselves submit nothing, and a disabled editor submits nothing at all.</p>
  </>,
  related: ['repeater', 'field', 'input', 'select', 'switch', 'textarea'],
}

export default page
