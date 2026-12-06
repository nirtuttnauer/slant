import { useState } from 'react'
import { Field, SecretInput, Stack } from '@tutn/slant'
import type { DocPage } from '../types'

// An editable key in a Field, uncontrolled, and a stored token shown once,
// read-only, with its reveal state held by the page.
function Demo() {
  const [revealed, setRevealed] = useState(false)
  return <Stack gap={16}>
    <Field>
      <Field.Label>API key</Field.Label>
      <SecretInput name="key" defaultValue="sl_demo_4f9a2c7e1b0d93" copyable />
      <Field.Description>Uncontrolled, in a Field: the label names it.</Field.Description>
    </Field>
    <Field>
      <Field.Label>Deploy token</Field.Label>
      <SecretInput size="sm" readOnly value="dpl_demo_7Hq2Lm9xV4sTe1" copyable revealed={revealed} onRevealedChange={setRevealed} />
      <Field.Description>Read-only, and {revealed ? 'showing' : 'hidden'}. Copy it now: it is shown once.</Field.Description>
    </Field>
  </Stack>
}

// SecretInput: a token or key field, masked until revealed, with copy.
const page: DocPage = {
  Demo,
  usage: `import { Field, SecretInput } from '@tutn/slant'

// In a Field, uncontrolled: masked, with a reveal toggle and a copy button.
<Field>
  <Field.Label>API key</Field.Label>
  <SecretInput name="key" defaultValue={savedKey} copyable />
</Field>

// A stored value shown once: read-only, and reveal and copy still work.
<SecretInput label="Deploy token" readOnly value={token} copyable />

// Controlled reveal, say to hide the value again when the dialog closes.
const [revealed, setRevealed] = useState(false)
<SecretInput label="Webhook secret" value={secret} onChange={event => setSecret(event.target.value)}
  revealed={revealed} onRevealedChange={setRevealed} />`,
  components: ['SecretInput'],
  props: [
    { name: '…rest', type: 'InputHTMLAttributes<HTMLInputElement>', description: 'The ref and every other attribute (name, value, defaultValue, onChange, placeholder, readOnly, aria-*, handlers) reach the <input>; className and style go on the group.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves to the input, then the reveal toggle, then the copy button' },
    { keys: 'Space / Enter', does: 'on the reveal toggle, shows or hides the value; on the copy button, copies it' },
  ],
  a11y: [
    'A native `<input>`: `type="password"` while the value is hidden, so screen readers read it as a protected field, and `type="text"` while it shows. It is named by a Field’s label, `aria-labelledby`, or `label`.',
    'The reveal toggle is a button named “Show value” (`messages.showValue`) with `aria-pressed`: pressed while the value shows. The name stays the same in both states, as `aria-pressed` already says which it is in; only its icon changes, from the eye to the struck-through eye.',
    'The copy button is an icon-only CopyButton named “Copy” (`messages.copy`), then “Copied” for a moment, and the root’s polite announcer says so. With no clipboard on the page it is `aria-disabled` while the value is hidden, and selects the shown text when pressed once it shows.',
    'A press on either button leaves focus where it was, so a reader typing in the field keeps typing, and the caret and selection stay put when the value is shown or hidden.',
    'Disabled, the input and both buttons are disabled. Read-only, the input is, and both buttons still work.',
  ],
  notes: <>
    <h3>Masked, in monospace</h3>
    <p>The value is set in the monospace face, so a token's characters line up and 0, O, l and 1 tell apart once it shows. The input sets <code>autoComplete="off"</code> (unless you pass your own), <code>spellCheck=&#123;false&#125;</code>, and turns off autocapitalise and autocorrect, so the browser neither offers saved passwords nor rewrites a key.</p>
    <h3>Copying</h3>
    <p><code>copyable</code> adds a copy button that copies the input's current value, hidden or not, controlled or not. Browsers never copy out of a password field, so the input is the copy's fallback only while the value shows: then a refused copy selects the text for the reader to copy themselves. While hidden, a refused copy just says it failed.</p>
    <p>On a page with no clipboard at all (served without HTTPS), the copy button is <code>aria-disabled</code> while the value is hidden, its tooltip saying copying isn't available here. Once the value shows it is pressable again: a press selects the input's text, and the tooltip says so.</p>
    <h3>Read-only values</h3>
    <p>For a value shown once, such as a token just created, pass <code>readOnly</code> and the <code>value</code>. The field takes the read-only surface, and reveal and copy work as usual.</p>
    <p>It is drawn as an <a href="/lab/slant/docs/input-group">Input group</a>, like <a href="/lab/slant/docs/search-field">Search field</a>.</p>
  </>,
  related: ['copy-button', 'input', 'input-group', 'field', 'search-field'],
}

export default page
