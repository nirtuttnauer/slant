import { useState } from 'react'
import { Field, ShortcutRecorder, Stack, type ShortcutConflict } from '@tutn/slant'
import type { DocPage } from '../types'

// Shortcuts the rest of the app already has.
const taken: ShortcutConflict[] = [{ keys: 'Mod+S', label: 'Save' }, { keys: 'Mod+P', label: 'Print' }, 'Mod+Shift+P']

// A controlled recorder that refuses the app's other shortcuts, and an uncontrolled one.
function Demo() {
  const [palette, setPalette] = useState<string | null>('Mod+K')
  return <Stack gap={16} style={{ maxWidth: 360 }}>
    <Field>
      <Field.Label>Open the command bar</Field.Label>
      <ShortcutRecorder value={palette} onValueChange={setPalette} conflicts={taken} />
      <Field.Description>Controlled: stored as “{palette ?? 'none'}”. Save and Print are taken, and the browser keeps its tab shortcuts.</Field.Description>
    </Field>
    <Field>
      <Field.Label>Toggle the sidebar</Field.Label>
      <ShortcutRecorder size="sm" name="sidebar" />
      <Field.Description>Uncontrolled. Letters need a modifier; F-keys may go alone.</Field.Description>
    </Field>
  </Stack>
}

// Shortcut recorder: a field that records a key combination.
const page: DocPage = {
  Demo,
  usage: `import { Field, ShortcutRecorder } from '@tutn/slant'

// Uncontrolled, in a Field: the label names it, and a hidden input submits
// the shortcut's canonical text under \`name\`.
<Field>
  <Field.Label>Open the command bar</Field.Label>
  <ShortcutRecorder defaultValue="Mod+K" name="palette"
    conflicts={[{ keys: 'Mod+S', label: 'Save' }, 'Mod+P']} />
</Field>

// Controlled: null means no shortcut, and the placeholder shows. One value
// serves every platform: "Mod+Shift+K" draws as ⌘ ⇧ K on a Mac, Ctrl Shift K elsewhere.
const [shortcut, setShortcut] = useState<string | null>('Mod+Shift+K')
<ShortcutRecorder label="Archive" value={shortcut} onValueChange={setShortcut} />

// Your own rule, after the built-in ones: return the reason to refuse.
<ShortcutRecorder label="Jump to a project"
  validate={combo => combo.alt ? 'Alt is kept for the editor' : null} />

// Inside a Field: its description and error describe the recorder, and its
// invalid, disabled and readOnly reach it.
<Field invalid={!shortcut}>
  <Field.Label>Archive</Field.Label>
  <ShortcutRecorder value={shortcut} onValueChange={setShortcut} />
  <Field.Error>Choose a shortcut, or turn archiving off.</Field.Error>
</Field>`,
  components: ['ShortcutRecorder'],
  props: [
    { name: '…rest', type: 'ButtonHTMLAttributes<HTMLButtonElement>', description: 'The ref and every other attribute (id, autoFocus, aria-*, data-*, handlers) reach the record button. Your onKeyDown and onClick run first and can call preventDefault to stop the recorder’s own handling. `className` and `style` go on the field drawn around it; `name` and `form` on the hidden input that carries the value.' },
    { name: 'ShortcutConflict', type: "string | { keys: string; label: string }", description: 'A shortcut another action has, in the text `value` takes (`"Mod+S"`), alone or with the action’s name: “⌘ S is already used by Save”.' },
    { name: 'KeyCombo', type: '{ key: string; mod: boolean; ctrl: boolean; alt: boolean; shift: boolean; meta: boolean }', description: 'What `validate` is given: the key (an uppercase letter or digit, a symbol, or a name such as `ArrowUp`, `Space`, `F5`) and the modifiers held. `mod` is ⌘ on Apple platforms and Ctrl elsewhere; `ctrl` is Control on a Mac, and `meta` the Windows key elsewhere.' },
  ],
  keyboard: [
    { keys: 'Enter / Space', does: 'start recording (a click does too, and a second click cancels)' },
    { keys: 'Ctrl, Alt, Shift, ⌘', does: 'while recording, held alone, show as key caps until the key that completes the shortcut' },
    { keys: 'any other combination', does: 'while recording, is checked and kept, ending the recording, or refused with the reason under the field, recording on' },
    { keys: 'Escape', does: 'while recording, cancels it and keeps the shortcut; nothing else hears it, so a Dialog around the field stays open' },
    { keys: 'Backspace / Delete', does: 'while recording, clear the shortcut' },
    { keys: 'Tab / Shift+Tab', does: 'end the recording without a change and move focus on, as ever' },
  ],
  a11y: [
    'The record button is named by a Field’s label (or `label`, or `aria-labelledby`) followed by the shortcut, through `aria-labelledby`: “Open the command bar, Control K”. The caps are hidden from screen readers and the shortcut is spoken in words, from `aria-keyshortcuts`’ names.',
    'Starting a recording is said politely, from a hint in the button’s description, and so is each outcome: the shortcut set, cleared, or the reason it was refused.',
    'A refusal shows under the field, in the button’s `aria-describedby`, with `aria-invalid` on the button while it shows. The Field’s description and error describe it too, and its `invalid` sets `aria-invalid`.',
    'While recording, every key but Tab is the recorder’s, so nothing on the page or in the browser fires; Tab always leaves, and Escape always gets out. Moving focus away ends the recording.',
    'Read-only, the button stays focusable and reads its shortcut but never records. Disabled, it is a disabled button and submits nothing.',
    'The recorder doesn’t set `aria-keyshortcuts` on itself, which would claim the shortcut presses it. Put that on the control the shortcut triggers.',
  ],
  notes: <>
    <h3>Recording</h3>
    <p>Pressing the field starts it listening: the border takes the accent, a slanted pixel pulses, and the field shows the modifiers held so far before the prompt. The first key that isn’t a modifier completes the combination, which is checked and either kept, ending the recording, or refused, with the reason under the field and the recording still on for another try. A key held down counts once. Escape cancels, Backspace or Delete clears, and Tab, a click elsewhere or a second click on the field ends it without a change. With <code>recording</code> and <code>onRecordingChange</code> you control it; setting it on moves focus to the field, which the keys need.</p>
    <h3>What it refuses</h3>
    <p>In this order, the first check that fails is the reason given:</p>
    <ul>
      <li>Combinations the browser or the system keeps (closing, opening and switching tabs and windows, quitting, the address bar, reloading), unless <code>allowReserved</code>.</li>
      <li>A printable key without Mod, Ctrl, Alt or Meta, which would fire while the reader types: K, Shift+K, Space. Named keys may go alone (F5, ArrowUp, Enter, Home). <code>requireModifier={'{false}'}</code> lets single keys through, for a game or a tool with no text to type.</li>
      <li>One of <code>conflicts</code>, by the keys it presses on this platform, so <code>Mod+S</code> and <code>Meta+S</code> are the same on a Mac. The recorder’s own shortcut is never a conflict, so you can pass the app’s whole list.</li>
      <li>Your <code>validate</code>, given the combination and its text, which returns the reason as a string.</li>
    </ul>
    <h3>One value for every platform</h3>
    <p>The value is text: modifiers, then the key, joined with <code>+</code>, in a fixed order (<code>"Mod+Alt+Shift+K"</code>). <code>Mod</code> is ⌘ on Apple platforms and Ctrl elsewhere, so a shortcut recorded on a Mac works on Windows, and the field draws it in each platform’s own caps and order: ⌥ ⇧ ⌘ K, or Ctrl Alt Shift K. A shortcut with Ctrl on a Mac keeps <code>Ctrl</code>, and one with the Windows key keeps <code>Meta</code>. Letters are recorded as the letter on the key even where a modifier types something else, such as ⌥K on a Mac or a letter on a Hebrew layout. The platform is read once the field has mounted, so a server render and the browser agree.</p>
    <h3>Forms</h3>
    <p>Given a <code>name</code>, the recorder renders a hidden input carrying the shortcut’s text, or an empty string while there is none, so it submits with a plain form; <code>form</code> ties it to a form elsewhere on the page. The button itself is <code>type="button"</code>, so it never submits.</p>
    <h3>Look</h3>
    <p>It is drawn like an <a href="/lab/slant/docs/input">Input</a> at each <code>size</code>, with the shortcut as <a href="/lab/slant/docs/kbd">Kbd</a> caps, kept in left-to-right order under right-to-left text, as shortcuts are written. With a shortcut and <code>clearable</code>, a small × at the inline end clears it and puts focus back on the field. A click on the Field’s label focuses the field without starting a recording.</p>
  </>,
  related: ['kbd', 'command-bar', 'field', 'select', 'search-field'],
}

export default page
