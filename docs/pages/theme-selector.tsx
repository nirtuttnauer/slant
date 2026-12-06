import { useState } from 'react'
import { Field, Slant, Stack, Text, ThemeSelector, type ThemeId } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

function Demo() {
  const [theme, setTheme] = useState<ThemeId>('moon')
  return <Stack gap={16}>
    <ThemeSelector value={theme} onValueChange={setTheme} />
    <Slant theme={theme} style={{ padding: 12, border: '1px solid var(--sl-line-strong)', borderRadius: 'var(--sl-radius)', background: 'var(--sl-bg)' }}>
      <Text muted>This box is a nested Slant root in the chosen theme: {theme}.</Text>
    </Slant>
    <Field>
      <Field.Label>Editor theme</Field.Label>
      <ThemeSelector size="sm" defaultValue="paper" />
      <Field.Description>Uncontrolled, small, and named by the field’s label.</Field.Description>
    </Field>
  </Stack>
}

// Theme selector: the four Slant themes as swatches, each painted in its own tokens.
const page: DocPage = {
  Demo,
  piece: pieceById('appearance'),
  usage: `import { Field, Slant, ThemeSelector, type ThemeId } from '@tutn/slant'

// Controlled: pass value and onValueChange, which gets the theme's id.
const [theme, setTheme] = useState<ThemeId>('moon')
<ThemeSelector value={theme} onValueChange={setTheme} />
<Slant theme={theme}>…</Slant>

// Uncontrolled: it starts on the nearest root's theme (or defaultValue), and a
// form submits the chosen id under its name.
<form>
  <ThemeSelector name="theme" size="sm" />
</form>

// In a Field, the field's label names the group.
<Field>
  <Field.Label>Editor theme</Field.Label>
  <ThemeSelector themes={themes.filter(theme => theme.dark)} />
  <Field.Description>Dark themes only.</Field.Description>
</Field>`,
  components: ['ThemeSelector'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'The ref, className, style and other attributes go on the radiogroup <div>.' },
  ],
  notes: <>
    <p>The options are native radios in a <code>radiogroup</code> named by <code>label</code> (“Theme” by default, from <code>messages.theme</code>), or by a <a href="/lab/slant/docs/field">Field</a>’s label. Tab reaches the chosen theme, the arrow keys move the choice, and a form submits the chosen id. Each radio is named by its theme’s name; the swatch is decoration.</p>
    <p>Each swatch is a nested <code>.slant</code> element with its theme’s <code>data-theme</code>, so it reads that theme’s own <code>--sl-bg</code>, <code>--sl-accent</code>, <code>--sl-surface</code> and radius, and stays true when the tokens change. The ring around the chosen swatch and the focus ring use the selector’s own theme.</p>
  </>,
}

export default page
