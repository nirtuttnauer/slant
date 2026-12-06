import { useState } from 'react'
import { Checkbox, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const files = ['brief.md', 'tokens.json', 'hero.png']

// A parent box over three files: indeterminate while some are checked, and a
// click on it checks them all. Then an uncontrolled card with a description,
// and a small disabled box.
function Demo() {
  const [picked, setPicked] = useState<string[]>(['brief.md', 'hero.png'])
  const all = picked.length === files.length ? true : picked.length > 0 ? 'indeterminate' : false
  const pick = (file: string, on: boolean) => setPicked(current => files.filter(entry => entry === file ? on : current.includes(entry)))
  return <Stack gap={18} style={{ maxWidth: 420 }}>
    <Stack gap={8}>
      <Checkbox checked={all} onCheckedChange={next => setPicked(next ? files : [])}>Attach all files</Checkbox>
      <Stack gap={8} style={{ paddingInlineStart: 24 }}>
        {files.map(file => <Checkbox key={file} checked={picked.includes(file)} onCheckedChange={on => pick(file, on)}>{file}</Checkbox>)}
      </Stack>
      <Text variant="hint">{picked.length} of {files.length} files attached.</Text>
    </Stack>
    <Checkbox variant="card" defaultChecked description="Keep a copy of every draft for 30 days.">Version history</Checkbox>
    <Checkbox size="sm" defaultChecked disabled>Managed by your admin</Checkbox>
  </Stack>
}

// Checkbox: a native checkbox drawn as the slanted square.
const page: DocPage = {
  Demo,
  usage: `import { Checkbox, Field } from '@tutn/slant'

// Controlled: checked and onCheckedChange.
const [autosave, setAutosave] = useState(true)
<Checkbox checked={autosave} onCheckedChange={setAutosave}>Auto-save drafts</Checkbox>

// 'indeterminate' draws the dash, for a parent box over a partly checked list.
// A click on it reports true.
const all = picked.length === files.length ? true : picked.length > 0 ? 'indeterminate' : false
<Checkbox checked={all} onCheckedChange={next => setPicked(next ? files : [])}>Attach all files</Checkbox>

// Uncontrolled: it keeps its own state from defaultChecked. A description sits
// under the label, and the card variant makes the whole row the target.
<Checkbox defaultChecked variant="card" description="Kept for 30 days">Daily snapshots</Checkbox>

// In a form it submits its value ("on" unless you set one) under name while checked.
<Checkbox name="sync" value="yes" defaultChecked>Sync</Checkbox>

// In a Field, the box takes the field's description, error and states; its text still names it.
<Field invalid={!agreed} required>
  <Checkbox checked={agreed} onCheckedChange={setAgreed} name="terms">I agree to the terms</Checkbox>
  <Field.Error>Agree to the terms to continue.</Field.Error>
</Field>`,
  components: ['Checkbox'],
  props: [
    { name: '…rest', type: 'InputHTMLAttributes<HTMLInputElement>', description: 'name, value, form, required, aria-* and the other input attributes, and the ref, reach the native checkbox. className and style go on the <label> around it.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves to the box; a disabled box is skipped' },
    { keys: 'Space', does: 'toggles it; an indeterminate box becomes checked' },
  ],
  a11y: [
    'The box is a native `<input type="checkbox">`, visually hidden inside a `<label>`, so screen readers, form validation and form data treat it as any checkbox. The drawn square and its check are `aria-hidden`, and the focus ring shows on the square.',
    'The children name the box and the `description` describes it (`aria-describedby`), so a long hint isn\'t read as part of the name. Without children, name the box with `aria-label`.',
    '`checked="indeterminate"` sets the input\'s `indeterminate` property, which screen readers announce as mixed. A controlled caller that keeps it indeterminate after a click keeps the dash.',
    'In a Field, one box takes the field\'s id, its description and error, `aria-invalid` and `required`. Its own text still names it.',
  ],
  notes: <p>A checkbox is a choice the form sends later. For a setting that applies the moment it changes, use a <a href="/lab/slant/docs/switch">switch</a>; for one choice out of several, a <a href="/lab/slant/docs/radio-group">radio group</a>; for several boxes with one value, a <a href="/lab/slant/docs/checkbox-group">checkbox group</a>.</p>,
  related: ['checkbox-group', 'switch', 'radio-group', 'field'],
}

export default page
