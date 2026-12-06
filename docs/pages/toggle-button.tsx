import { useState } from 'react'
import { BellIcon, ButtonGroup, EyeIcon, Row, Stack, Text, ToggleButton } from '@tutn/slant'
import type { DocPage } from '../types'

// A controlled toggle with a readout, an uncontrolled icon toggle, and two in
// a ButtonGroup, where they take the group's variant and the primary one fills
// only while pressed.
function Demo() {
  const [watching, setWatching] = useState(false)
  return <Stack gap={14}>
    <Row>
      <ToggleButton pressed={watching} onPressedChange={setWatching} size="sm"><EyeIcon size={14} />Watch</ToggleButton>
      <ToggleButton defaultPressed icon size="sm" aria-label="Notify me"><BellIcon size={14} /></ToggleButton>
      <ButtonGroup label="Editor" size="sm">
        <ToggleButton defaultPressed>Wrap</ToggleButton>
        <ToggleButton variant="primary">Preview</ToggleButton>
      </ButtonGroup>
    </Row>
    <Text variant="hint">{watching ? 'Watching this task.' : 'Not watching.'} Each toggle is its own tab stop; Space and Enter press it.</Text>
  </Stack>
}

// Toggle button: a button that stays pressed until it is pressed again.
const page: DocPage = {
  Demo,
  usage: `import { ButtonGroup, ToggleButton } from '@tutn/slant'

// Controlled: pass pressed and onPressedChange.
const [watching, setWatching] = useState(false)
<ToggleButton pressed={watching} onPressedChange={setWatching}><EyeIcon /> Watch</ToggleButton>

// Uncontrolled: leave pressed out; it keeps its own state from defaultPressed.
<ToggleButton defaultPressed icon aria-label="Notify me"><BellIcon /></ToggleButton>

// In a ButtonGroup it takes the group's size and variant, like any Button.
// A primary toggle fills with its tone only while pressed.
<ButtonGroup label="Editor" size="sm">
  <ToggleButton defaultPressed>Wrap</ToggleButton>
  <ToggleButton variant="primary">Preview</ToggleButton>
</ButtonGroup>

// For a set with one tab stop and arrow keys, put them in a ToggleGroup.`,
  components: ['ToggleButton'],
  props: [
    { name: '…rest', type: 'ButtonProps', description: 'Every Button prop but asChild and loading (tone, size, icon, fullWidth), and every button attribute. They and the ref reach the <button>.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves to the toggle; each one outside a ToggleGroup is its own tab stop' },
    { keys: 'Space / Enter', does: 'presses or releases it' },
  ],
  a11y: [
    'A native `<button type="button">` with `aria-pressed`: screen readers read "toggle button, pressed" or "not pressed".',
    'Keep the name the same in both states ("Watch", not "Watch" then "Unwatch"). `aria-pressed` already says whether it is on, so a changing name reads as "Unwatch, pressed".',
    'An `icon` toggle has no text: give it an `aria-label`.',
    'Pressed shows as a raised surface with an inset hairline, not as a change of colour alone.',
    'Disabled, it keeps its state and ignores clicks and keys.',
  ],
  notes: <>
    <h3>Pressed, not checked</h3>
    <p>A toggle button's state is <code>pressed</code>, <code>defaultPressed</code> and <code>onPressedChange</code>, after the <code>aria-pressed</code> it sets, rather than the <code>checked</code> a <a href="/lab/slant/docs/switch">Switch</a> or checkbox uses: a pressed button is still a button. Use a Switch for a setting that takes effect at once, and a toggle for a formatting or view option beside other buttons.</p>
    <h3>Look</h3>
    <p>On its own a toggle is ghost. Inside a <a href="/lab/slant/docs/button-group">ButtonGroup</a> or <a href="/lab/slant/docs/toggle-group">ToggleGroup</a> it takes the group's variant and size, unless it sets its own. Pressed, it shows the raised surface and inset hairline of Segmented's chosen option; released, an accent or neutral toggle's text is muted. <code>data-pressed</code> mirrors <code>aria-pressed</code> for your own styles.</p>
  </>,
  related: ['toggle-group', 'button', 'switch', 'button-group'],
}

export default page
