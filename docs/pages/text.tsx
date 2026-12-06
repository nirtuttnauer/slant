import { useId } from 'react'
import { Input, List, ListItem, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const variants = [
  { variant: 'title', sample: 'Persist checkpoints', spec: 'title · 14px · <p>' },
  { variant: 'body', sample: 'Saved every five minutes.', spec: 'body · 13px · <p>' },
  { variant: 'hint', sample: 'Applies to every branch.', spec: 'hint · 12px · <p>' },
  { variant: 'label', sample: 'Branch', spec: 'label · 11px · <span>' },
  { variant: 'mono', sample: 'TASK-24', spec: 'mono · 12px · <span>' },
] as const

// The five variants with their size and default element, then Text as a field's label, hint and timestamp.
function Demo() {
  const id = useId()
  return <Stack gap={14}>
    <List>
      {variants.map(item => <ListItem key={item.variant}><Text variant={item.variant}>{item.sample}</Text><Text variant="mono" muted>{item.spec}</Text></ListItem>)}
      <ListItem><Text muted>Last saved 2m ago.</Text><Text variant="mono" muted>body muted</Text></ListItem>
    </List>
    <Stack gap={6}>
      <Text as="label" variant="label" htmlFor={id}>Branch</Text>
      <Input id={id} mono defaultValue="main" aria-describedby={`${id}-hint`} />
      <Text id={`${id}-hint`} variant="hint">The agent works here. Last pushed <Text as="time" variant="mono" dateTime="2026-10-30T09:12">09:12</Text>.</Text>
    </Stack>
  </Stack>
}

// Text: the kit's type scale, on any element.
const page: DocPage = {
  Demo,
  usage: `import { Text } from '@tutn/slant'

<Text variant="title" as="h2">Checkpoints</Text>   // a heading needs as
<Text>Saved every five minutes.</Text>              // body, a <p>
<Text muted>Last saved 2m ago.</Text>
<Text variant="hint">Applies to every branch.</Text>
<Text variant="mono">TASK-24</Text>                 // label and mono are spans

// as picks the element; htmlFor and dateTime go with label and time.
<Text as="label" variant="label" htmlFor="branch">Branch</Text>
<Text as="time" variant="mono" dateTime="2026-10-30T09:12">09:12</Text>`,
  components: ['Text'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, id and every other attribute go on the element, and a ref reaches it.' },
  ],
  a11y: [
    '`variant` changes only the look; `as` picks the element. A title is a `<p>` until you pass `as="h2"` (or h3, h4), and only then is it a heading screen readers can jump to.',
    'The label variant is a `<span>`. To name a control, make it a real label: `as="label"` with `htmlFor`.',
    'Muted and hint text hold 4.5:1 against the theme\'s background and surfaces in every theme.',
  ],
  related: ['layout', 'tokens', 'kbd', 'visually-hidden'],
}

export default page
