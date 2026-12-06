import { useId, useState } from 'react'
import { Badge, Button, Card, Row, Segmented, Sparkline, Stack, Switch, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const elevations = [{ value: '0', label: '0' }, { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }] as const
const sessions = [140, 162, 155, 190, 176, 214, 247]

// A switch with its visible label.
function Toggle({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <Row gap={8}><Switch id={id} size="sm" checked={checked} onCheckedChange={onChange} /><Text as="label" variant="label" htmlFor={id}>{label}</Text></Row>
}

// One card with every slot and setting behind a control. The body is a chart,
// so it reads well with padding and without.
function Demo() {
  const id = useId()
  const [title, setTitle] = useState(true)
  const [header, setHeader] = useState(true)
  const [footer, setFooter] = useState(true)
  const [padding, setPadding] = useState(true)
  const [elevation, setElevation] = useState<typeof elevations[number]['value']>('1')
  const lift = Number(elevation) as 0 | 1 | 2 | 3
  const props = [title && 'title="Sessions"', header && 'header={…}', footer && 'footer={…}', !padding && 'padding={false}', lift > 0 && `elevation={${lift}}`].filter(Boolean)
  return <Stack gap={16}>
    <Row gap={16}>
      <Toggle id={`${id}-title`} label="title" checked={title} onChange={setTitle} />
      <Toggle id={`${id}-header`} label="header" checked={header} onChange={setHeader} />
      <Toggle id={`${id}-footer`} label="footer" checked={footer} onChange={setFooter} />
      <Toggle id={`${id}-padding`} label="padding" checked={padding} onChange={setPadding} />
      <Row gap={10}><Text variant="label">elevation</Text><Segmented size="sm" options={elevations} value={elevation} onValueChange={setElevation} label="elevation" /></Row>
    </Row>
    <Card title={title ? 'Sessions · 7 days' : undefined} header={header ? <Badge tone="success">+12%</Badge> : undefined} padding={padding} elevation={lift}
      footer={footer ? <><Button size="sm" variant="ghost">Export</Button><Button size="sm">Open report</Button></> : undefined}>
      <Sparkline series={sessions} height={72} label="Sessions over the last 7 days, rising" style={{ width: '100%' }} />
    </Card>
    <Text variant="mono" muted as="p">{`<Card${props.length ? ' ' + props.join(' ') : ''}>`}</Text>
  </Stack>
}

// Card: a surface with a header row, a body and a footer.
const page: DocPage = {
  Demo,
  usage: `import { Badge, Button, Card, CommandBar, Text } from '@tutn/slant'

// A border, the theme's radius, and an 18px padded body.
<Card><Text>Saved 4 minutes ago on TASK-24.</Text></Card>

// A title alone sits over the body, in the same padded box.
<Card title="Checkpoint"><Text>Saved 4 minutes ago on TASK-24.</Text></Card>

// A header or a footer splits the card into regions, with hairlines between them.
<Card title="Checkpoint" header={<Badge tone="success">Saved</Badge>} elevation={1}
  footer={<><Button size="sm">Discard</Button><Button size="sm" variant="primary">Restore</Button></>}>
  <Text>Saved 4 minutes ago on TASK-24.</Text>
</Card>

// padding={false} lets content with its own padding run to the edges.
<Card padding={false}><CommandBar commands={commands} onRun={run} /></Card>

// A named region: a real heading as the title, and the section labelled by it.
<Card as="section" aria-labelledby="usage-title"
  title={<Text as="h2" variant="label" id="usage-title">Usage</Text>}>…</Card>`,
  components: ['Card'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLElement>', description: 'className, style, id, aria-* and handlers go on the root element, and so does the ref. HTML\'s title attribute isn\'t one of them: title is the header slot.' },
  ],
  notes: <p>In the header row the title takes the free space, which puts the <code>header</code> content at the end, and the row wraps on narrow screens. The footer lines its children up at the end. With neither a header nor a footer there are no hairlines: a title alone sits over the body in one padded box. Slots that are <code>undefined</code>, <code>null</code>, <code>false</code> or an empty string render nothing, so <code>footer=&#123;saving &amp;&amp; …&#125;</code> works. A card is a block that fills the width it's given; in a <a href="/lab/slant/docs/row">Row</a>, give it <code>style=&#123;&#123; flex: 1 &#125;&#125;</code> to share the row.</p>,
  a11y: [
    'Card adds no role and no name. When it stands for a region, render it `as="section"` and point `aria-labelledby` at its title; use `as="article"` for self-contained content, and `as="li"` inside a list.',
    'The title is styled text, not a heading. Pass a heading when it belongs in the outline: `title={<Text as="h3" variant="label">Checkpoint</Text>}` keeps the same look.',
    'Card isn\'t interactive. To make one clickable, put a link or a button inside it, on the title say, rather than an `onClick` on the card, so it has a role, a name and a tab stop.',
    'The edge is a 1px border in every theme and `elevation` only adds a shadow, so the card stays outlined where shadows are dropped, as in forced-colours mode.',
  ],
  related: ['stack', 'stat-card', 'command-bar', 'layout'],
}

export default page
