import { useId, useState } from 'react'
import { List, ListItem, Stack, Switch, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

function Demo() {
  const id = useId()
  const [sync, setSync] = useState(true)
  return <Stack gap={14}>
    <List>
      <ListItem>
        <div><Text id={`${id}-sync`} variant="title">Sync checkpoints</Text><Text variant="hint">Controlled: {sync ? 'on' : 'off'}</Text></div>
        <Switch checked={sync} onCheckedChange={setSync} aria-labelledby={`${id}-sync`} />
      </ListItem>
      <ListItem>
        <div><Text id={`${id}-notify`} variant="title">Notify on review</Text><Text variant="hint">Uncontrolled: it keeps its own state</Text></div>
        <Switch aria-labelledby={`${id}-notify`} />
      </ListItem>
      <ListItem size="sm">
        <div><Text id={`${id}-compact`} variant="title">Compact rows</Text><Text variant="hint">The small size, for dense lists</Text></div>
        <Switch size="sm" defaultChecked aria-labelledby={`${id}-compact`} />
      </ListItem>
      <ListItem>
        <div><Text variant="title">Managed by your admin</Text><Text variant="hint">Disabled switches keep their state</Text></div>
        <Switch checked disabled aria-label="Managed by your admin" />
      </ListItem>
    </List>
  </Stack>
}

// Switch: an accessible toggle with the slanted pixel as its knob.
const page: DocPage = {
  Demo,
  piece: pieceById('switches'),
  usage: `import { Switch } from '@tutn/slant'

// Controlled: pass checked and onCheckedChange.
const [sync, setSync] = useState(true)
<Switch checked={sync} onCheckedChange={setSync} aria-label="Sync checkpoints" />

// Uncontrolled: leave checked out; it keeps its own state from defaultChecked.
<Switch defaultChecked onCheckedChange={save} aria-labelledby="notify-label" />

// In a form: with a name it submits like a checkbox, its value only while on.
<form>
  <Switch name="autosave" value="yes" size="sm" aria-label="Auto-save" />
</form>`,
  components: ['Switch'],
  props: [
    { name: 'aria-label / aria-labelledby', type: 'string', description: 'One of them is required: the switch has no text of its own.' },
    { name: '…rest', type: 'ButtonHTMLAttributes', description: 'Other button attributes and the ref reach the button, which has role="switch".' },
  ],
}

export default page
