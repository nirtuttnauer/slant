import { useId, useState } from 'react'
import { List, ListItem, Switch, Text } from '@tutn/slant'

const settings = [
  { key: 'sync', label: 'Sync checkpoints', hint: 'Keep progress in the project folder' },
  { key: 'notify', label: 'Notify on review', hint: 'When an agent hands work back' },
  { key: 'offline', label: 'Work offline', hint: 'Queue changes until you reconnect' },
] as const

// Switches with a slanted pixel knob.
export default function Switches() {
  const id = useId()
  const [on, setOn] = useState<Record<string, boolean>>({ sync: true, notify: false, offline: true })
  return <List>
    {settings.map(setting => <ListItem key={setting.key}>
      <div>
        <Text variant="title" id={`${id}-${setting.key}`}>{setting.label}</Text>
        <Text variant="hint">{setting.hint}</Text>
      </div>
      <Switch checked={on[setting.key]} onCheckedChange={checked => setOn(values => ({ ...values, [setting.key]: checked }))}
        aria-labelledby={`${id}-${setting.key}`} />
    </ListItem>)}
  </List>
}
