import { useId, useState } from 'react'
import { Badge, Button, Card, Row, Segmented, Stack, Switch, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const justifies = [{ value: 'start', label: 'start' }, { value: 'center', label: 'center' }, { value: 'between', label: 'between' }, { value: 'end', label: 'end' }] as const
const aligns = [{ value: 'start', label: 'start' }, { value: 'center', label: 'center' }, { value: 'end', label: 'end' }, { value: 'stretch', label: 'stretch' }] as const

// One row in a card, with its justify, align and wrap set from the controls above it.
function Demo() {
  const id = useId()
  const [justify, setJustify] = useState<typeof justifies[number]['value']>('between')
  const [align, setAlign] = useState<typeof aligns[number]['value']>('center')
  const [wrap, setWrap] = useState(true)
  return <Stack gap={16}>
    <Stack gap={8}>
      <Row gap={10}><Text variant="label">justify</Text><Segmented size="sm" options={justifies} value={justify} onValueChange={setJustify} label="justify" /></Row>
      <Row gap={10}><Text variant="label">align</Text><Segmented size="sm" options={aligns} value={align} onValueChange={setAlign} label="align" /></Row>
      <Row gap={10}><Switch id={`${id}-wrap`} size="sm" checked={wrap} onCheckedChange={setWrap} /><Text as="label" variant="label" htmlFor={`${id}-wrap`}>wrap</Text></Row>
    </Stack>
    <Card>
      <Row justify={justify} align={align} wrap={wrap}>
        <div><Text variant="title">Draft the handoff</Text><Text variant="hint">TASK-24 · two files changed</Text></div>
        <Badge tone="warning">Review</Badge>
        <Button size="sm">Open</Button>
      </Row>
    </Card>
    <Text variant="mono" muted as="p">{`<Row justify="${justify}" align="${align}"${wrap ? '' : ' wrap={false}'}>`}</Text>
  </Stack>
}

// Row: children side by side, wrapping, with a gap and alignment.
const page: DocPage = {
  Demo,
  usage: `import { Avatar, Badge, Button, Row, Text } from '@tutn/slant'

// Side by side, 8px apart, centred on the cross axis, wrapping when out of room.
<Row><Badge tone="success">Live</Badge><Text muted>Deployed 2 minutes ago</Text></Row>

// A header: the title at the start, the actions at the end.
<Row justify="between">
  <Text as="h2" variant="title">Checkpoints</Text>
  <Row gap={6}><Button size="sm" variant="ghost">Export</Button><Button size="sm" variant="primary">New</Button></Row>
</Row>

// One line that never wraps, its children lined up at the top.
<Row wrap={false} align="start" gap={12}>
  <Avatar initials="AK" name="Ada K." />
  <Text>A message that wraps inside its own box instead of under the avatar.</Text>
</Row>

// A bar of links.
<Row as="nav" aria-label="Task" gap={16}>
  <a href="#files">Files</a><a href="#checks">Checks</a>
</Row>`,
  components: ['Row'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLElement>', description: 'className, style, id, aria-* and handlers go on the root element, and so does the ref. A gap in style wins over the gap prop.' },
  ],
  notes: <p>Row is a flex row. Children keep their own width and shrink when space runs out; a child holding text can shrink until its longest word, and with <code>wrap</code> on, whole children move to the next line first. For a column use <a href="/lab/slant/docs/stack">Stack</a>; for a row spread to both ends with a hairline above it, use a <a href="/lab/slant/docs/list-item">List item</a>.</p>,
  a11y: [
    'Row adds no role. Use `as="nav"` with an `aria-label` for a bar of links, `as="header"` or `as="footer"` for a page region, and `as="ul"` (with `role="list"`) when the children are a list.',
    '`justify` and `align` move children but never reorder them, so the reading order and the Tab order follow the DOM. Under `dir="rtl"` the row mirrors: start is on the right.',
    'Keep `wrap` on for anything that has to fit a 320px screen or 400% zoom. A row that can\'t wrap pushes its content past the edge instead of reflowing.',
  ],
  related: ['stack', 'list-item', 'card', 'layout'],
}

export default page
