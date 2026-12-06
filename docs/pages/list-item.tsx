import { useId, useState } from 'react'
import { Avatar, Button, DownloadIcon, List, ListItem, Row, Segmented, Stack, Switch, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const sizes = [{ value: 'md', label: 'md' }, { value: 'sm', label: 'sm' }] as const
const aligns = [{ value: 'center', label: 'center' }, { value: 'start', label: 'start' }] as const
const widths = [{ value: 'wide', label: 'wide' }, { value: 'narrow', label: 'narrow' }] as const
const costs = [{ label: 'Anthropic API', amount: '$1,284.10' }, { label: 'Vercel', amount: '$212.00' }, { label: 'Fly.io', amount: '$48.75' }]
const files = [{ name: 'handoff.md', size: '4 KB' }, { name: 'eval-results.csv', size: '2.4 MB' }, { name: 'notes.txt', size: '812 B' }]
const settings = [
  { key: 'sync', title: 'Sync checkpoints', hint: 'Push every checkpoint to the shared log as soon as it is saved, so the next agent starts from the latest one.', on: true },
  { key: 'notify', title: 'Notify on review', hint: 'Send a message when a handoff is waiting for review.', on: false },
]
const people = [
  { initials: 'AL', name: 'Ada Lovelace', status: 'online', note: 'Reviewing the eval results from last night\'s run before the handoff goes out' },
  { initials: 'GH', name: 'Grace Hopper', status: 'away', note: 'Back at two' },
] as const

// Four lists: one-line rows for size, rows whose start runs to two lines for
// align, rows with media and actions, whose content truncates, and rows that
// stack their value under the label when the list is narrow.
function Demo() {
  const id = useId()
  const [size, setSize] = useState<typeof sizes[number]['value']>('md')
  const [align, setAlign] = useState<typeof aligns[number]['value']>('center')
  const [width, setWidth] = useState<typeof widths[number]['value']>('narrow')
  return <Stack gap={20}>
    <Stack gap={10}>
      <Row gap={10}><Text variant="label">size</Text><Segmented size="sm" options={sizes} value={size} onValueChange={setSize} label="size" /></Row>
      <List aria-label="Files">
        {files.map(file => <ListItem key={file.name} size={size}>
          <Text variant="mono">{file.name}</Text>
          <Row gap={6}><Text variant="mono" muted>{file.size}</Text><Button icon size="sm" variant="ghost" aria-label={`Download ${file.name}`}><DownloadIcon size={13} /></Button></Row>
        </ListItem>)}
      </List>
    </Stack>
    <Stack gap={10}>
      <Row gap={10}><Text variant="label">align</Text><Segmented size="sm" options={aligns} value={align} onValueChange={setAlign} label="align" /></Row>
      <List aria-label="Settings">
        {settings.map(setting => <ListItem key={setting.key} align={align}>
          <div><Text id={`${id}-${setting.key}`} variant="title">{setting.title}</Text><Text variant="hint">{setting.hint}</Text></div>
          <Switch defaultChecked={setting.on} aria-labelledby={`${id}-${setting.key}`} />
        </ListItem>)}
      </List>
    </Stack>
    <Stack gap={10}>
      <Text variant="label">media and actions</Text>
      <List aria-label="People">
        {people.map(person => <ListItem key={person.name}
          media={<Avatar initials={person.initials} name={person.name} size={28} status={person.status} />}
          actions={<Button size="sm" variant="ghost" aria-label={`Message ${person.name}`}>Message</Button>}>
          <Text as="strong">{person.name}</Text> <Text as="span" muted>{person.note}</Text>
        </ListItem>)}
      </List>
    </Stack>
    <Stack gap={10}>
      <Row gap={10}><Text variant="label">stack</Text><Segmented size="sm" options={widths} value={width} onValueChange={setWidth} label="stack" /></Row>
      <List aria-label="Costs" style={{ maxInlineSize: width === 'narrow' ? 260 : 480 }}>
        {costs.map(cost => <ListItem key={cost.label} stack>
          <Text>{cost.label}</Text><Text variant="mono">{cost.amount}</Text>
        </ListItem>)}
      </List>
    </Stack>
  </Stack>
}

// List item: one row of a List, its content spread to both ends, or between a
// leading media slot and trailing actions.
const page: DocPage = {
  Demo,
  usage: `import { Avatar, Badge, List, ListItem, Menu, Row, Switch, Text } from '@tutn/slant'

<List>
  {/* Two children: what the row is at the start, its state or action at the end. */}
  <ListItem><Text>Persist checkpoints</Text><Badge tone="success">Done</Badge></ListItem>

  {/* More at one end: group it in a div or a Row. Name the action from the row's text. */}
  <ListItem>
    <div><Text id="sync" variant="title">Sync checkpoints</Text><Text variant="hint">Push each one as it lands.</Text></div>
    <Switch defaultChecked aria-labelledby="sync" />
  </ListItem>

  {/* Dense: one control tall, for one-line rows. */}
  <ListItem size="sm"><Text variant="mono">handoff.md</Text><Text variant="mono" muted>4 KB</Text></ListItem>

  {/* Line both ends up at the top when the start runs to several lines. */}
  <ListItem align="start">…</ListItem>

  {/* Slots: media leads, actions trail, and the children between them truncate. */}
  <ListItem media={<Avatar initials="AL" name="Ada Lovelace" />}
    actions={<Menu label="Actions for Ada" trigger="More" items={actions} onSelect={run} />}>
    Ada Lovelace
  </ListItem>

  {/* With slots, align="start" wraps the content instead. */}
  <ListItem align="start" media={…} actions={…}>…</ListItem>

  {/* In a list narrower than 20rem, stack puts the value under its label. */}
  <ListItem stack><Text>Anthropic API</Text><Text variant="mono">$1,284.10</Text></ListItem>
</List>`,
  components: ['ListItem'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLElement>', description: 'className, style, id, aria-* and handlers go on the li or div, and so does the ref.' },
  ],
  notes: <>
    <p>A list item is a flex row that spreads its children with <code>space-between</code>: two children go to the two ends, and a third lands in the middle, so group what belongs together in a <a href="/lab/slant/docs/row">Row</a> or a <code>div</code>. A regular row has 10px above and below it and a hairline on top; the first row has no hairline and no space above it. A <code>sm</code> row has no padding and is one control tall instead, 34px at regular density, so it suits one-line rows: taller content grows the row but touches the hairlines. In a <code>divided=&#123;false&#125;</code> list every row, whatever its size, gets 4px above and below and no hairline.</p>
    <p>Give it <code>media</code> or <code>actions</code> and it lays out three parts instead: the media, a content column that holds the children (<code>.sl-list-item-content</code>), and the actions. Media and actions keep their size; the content takes the rest and cuts a long line off with an ellipsis, or wraps when the item has <code>align="start"</code>. The ellipsis shows on text and inline elements, like the spans above; a block child such as a Text paragraph is clipped without one. An empty slot (<code>undefined</code>, <code>null</code>, <code>false</code> or <code>''</code>) counts as not set, so <code>cond &amp;&amp; &lt;Button /&gt;</code> works, and with neither slot set the markup is the plain row.</p>
    <p>With <code>stack</code>, a row narrower than 20rem puts its second end under the first, both from the start edge, instead of squeezing a label and its value onto one line; wider, it looks like any other row. It measures the row, not the window, so a list in a narrow pane stacks on a wide screen. The item is the container query, and an element can't query its own width, so without slots <code>stack</code> wraps the children in a <code>div.sl-list-item-body</code> that does the spreading; with <code>media</code> or <code>actions</code> the content column's children stack instead, and its text wraps rather than truncating. The slots stay beside it. A container takes its width from its parent, never from its content, so a stacking item fills its list; give a list that sits in something shrink-to-fit, such as an inline-block or a flex item without a width, a width of its own. Without <code>stack</code> the markup and the layout are unchanged.</p>
  </>,
  a11y: [
    'A list item renders an `li`, which belongs in a `ul` or `ol`: List renders a `ul` by default. Inside `List as="div"`, pass `as="div"` too.',
    'The row has no role and no tab stop of its own. Put the action inside it, a Switch, a Button or a link, and name it from the row\'s text with `aria-labelledby`, as the settings rows above do.',
    'Keep the start content first in the DOM and the action last. The row spreads them apart but never reorders them, so the reading order and the Tab order match the screen, in either direction. Slots keep that order too: media, content, actions.',
    'Name the actions after the row, as the Message buttons above do with `aria-label="Message Ada Lovelace"`: the visible word first, then whom it is for. Give a Menu in `actions` a `label` like "Actions for Ada".',
    'Truncated text is still all there for a screen reader, but sighted users lose the end of it. If that part matters, use `align="start"` so it wraps.',
    'A stacked row keeps its DOM order, label then value, so it reads the same at every width; only the layout moves.',
  ],
  related: ['list', 'row', 'avatar', 'menu'],
}

export default page
