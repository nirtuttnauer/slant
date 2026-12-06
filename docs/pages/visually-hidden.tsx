import { useId, useState } from 'react'
import { Badge, Button, List, ListItem, PlusIcon, Row, Stack, Switch, Text, TrashIcon, VisuallyHidden } from '@tutn/slant'
import type { DocPage } from '../types'

// Icon buttons named by hidden text, and repeated buttons that say which file they act on. The switch shows the hidden words.
function Demo() {
  const id = useId()
  const [shown, setShown] = useState(false)
  const hidden = (text: string) => shown ? <Badge tone="accent">{text}</Badge> : <VisuallyHidden>{text}</VisuallyHidden>
  return <Stack gap={14}>
    <Row gap={8}><Switch id={id} size="sm" checked={shown} onCheckedChange={setShown} aria-labelledby={`${id}-label`} /><Text as="label" id={`${id}-label`} htmlFor={id}>Show the hidden text</Text></Row>
    <Row>
      <Button icon={!shown} variant="ghost"><TrashIcon size={15} />{hidden('Delete checkpoint')}</Button>
      <Button icon={!shown}><PlusIcon size={15} />{hidden('New task')}</Button>
    </Row>
    <List>
      <ListItem><Text variant="mono">handoff.md</Text><Button size="sm">Retry{hidden(' handoff.md')}</Button></ListItem>
      <ListItem><Text variant="mono">schema.sql</Text><Button size="sm">Retry{hidden(' schema.sql')}</Button></ListItem>
    </List>
  </Stack>
}

// Visually hidden: text for screen readers only.
const page: DocPage = {
  Demo,
  usage: `import { Button, TrashIcon, VisuallyHidden } from '@tutn/slant'

// The hidden text names the button; the icon is aria-hidden.
<Button icon><TrashIcon /><VisuallyHidden>Delete checkpoint</VisuallyHidden></Button>

// Extra words where the visible ones lean on what's around them.
<Button size="sm">Retry<VisuallyHidden> handoff.md</VisuallyHidden></Button>

// as picks the element: a legend for a fieldset, a caption for a table.
<fieldset>
  <VisuallyHidden as="legend">Choose a plan</VisuallyHidden>
  …
</fieldset>`,
  components: ['VisuallyHidden'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, id and every other attribute go on the element, and a ref reaches it. With an id, a control can point at it through aria-labelledby or aria-describedby.' },
  ],
  a11y: [
    'Hidden from sight only. The `sl-sr` class clips it to a 1px box, so screen readers still read it; `display: none` or `hidden` would hide it from everyone.',
    'It stays hidden when focused, so keep links and buttons out of it: a keyboard user would land on something they can\'t see.',
    'Start an addition with a space or a comma (`<VisuallyHidden>, done</VisuallyHidden>`) so the words don\'t run together. Stepper does exactly this.',
    'Prefer visible text when there is room. Hidden text suits icon-only buttons and repeated actions, such as Retry or Remove, that need the item\'s name.',
  ],
  related: ['button', 'icons', 'stepper', 'table'],
}

export default page
