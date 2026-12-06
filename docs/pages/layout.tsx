import { useId, useState } from 'react'
import { Badge, Button, Card, Kbd, List, ListItem, Row, Stack, Text, VisuallyHidden } from '@tutn/slant'
import type { DocPage } from '../types'

const files = [{ name: 'handoff.md', size: '4 KB' }, { name: 'eval-results.csv', size: '2.4 MB' }, { name: 'notes.txt', size: '812 B' }]
const states = { saved: { tone: 'success', text: 'Saved' }, restored: { tone: 'accent', text: 'Restored' }, discarded: { tone: 'neutral', text: 'Discarded' } } as const

// A checkpoint built from every piece the guide covers: a Card around a Stack,
// a Row over a List, Text throughout, Kbd in the hint, and VisuallyHidden in the badge.
function Demo() {
  const id = useId()
  const [state, setState] = useState<keyof typeof states>('saved')
  return <Card as="article" aria-labelledby={`${id}-title`} elevation={1}
    title={<Text as="h3" variant="label" id={`${id}-title`}>Checkpoint · TASK-24</Text>}
    header={<Badge tone={states[state].tone} pixel role="status"><VisuallyHidden>Checkpoint </VisuallyHidden>{states[state].text}</Badge>}
    footer={<><Button size="sm" variant="ghost" onClick={() => setState('discarded')}>Discard</Button><Button size="sm" variant="primary" onClick={() => setState('restored')}>Restore</Button></>}>
    <Stack gap={14}>
      <div><Text variant="title">Draft the handoff</Text><Text muted>Saved 4 minutes ago, with three files changed since the last review.</Text></div>
      <Stack gap={6}>
        <Row justify="between"><Text variant="label" id={`${id}-files`}>Changed files</Text><Text variant="mono" muted>3 files · 2.4 MB</Text></Row>
        <List aria-labelledby={`${id}-files`}>
          {files.map(file => <ListItem key={file.name} size="sm"><Text variant="mono">{file.name}</Text><Text variant="mono" muted>{file.size}</Text></ListItem>)}
        </List>
      </Stack>
      <Text variant="hint">Press <Kbd>Tab</Kbd> to reach Discard and Restore, and <Kbd>Enter</Kbd> to run one.</Text>
    </Stack>
  </Card>
}

const link = (slug: string, title: string) => <a href={`/lab/slant/docs/${slug}`}>{title}</a>

// Layout & text: how the primitives combine, with a link to each one's page.
const page: DocPage = {
  Demo,
  usage: `import { Badge, Button, Card, Kbd, List, ListItem, Row, Stack, Text, VisuallyHidden } from '@tutn/slant'

// The surface: a Card, named by a real heading in its title slot.
<Card as="article" aria-labelledby="checkpoint" elevation={1}
  title={<Text as="h3" variant="label" id="checkpoint">Checkpoint · TASK-24</Text>}
  header={<Badge tone="success"><VisuallyHidden>Checkpoint </VisuallyHidden>Saved</Badge>}
  footer={<><Button size="sm" variant="ghost">Discard</Button><Button size="sm" variant="primary">Restore</Button></>}>
  {/* The rhythm, top to bottom: a Stack, loose between groups. */}
  <Stack gap={14}>
    <div>
      <Text variant="title">Draft the handoff</Text>
      <Text muted>Saved 4 minutes ago.</Text>
    </div>
    {/* A tighter Stack inside a group: a Row of two ends over a List of rows. */}
    <Stack gap={6}>
      <Row justify="between"><Text variant="label" id="files">Changed files</Text><Text variant="mono" muted>3 files</Text></Row>
      <List aria-labelledby="files">
        {files.map(file => <ListItem key={file.name} size="sm">
          <Text variant="mono">{file.name}</Text><Text variant="mono" muted>{file.size}</Text>
        </ListItem>)}
      </List>
    </Stack>
    <Text variant="hint">Press <Kbd>Tab</Kbd> to reach the actions.</Text>
  </Stack>
</Card>`,
  notes: <>
    <h3>The pieces</h3>
    <ul>
      <li>{link('stack', 'Stack')} puts its children in a column, 10px apart unless you set <code>gap</code>. It's a one-column grid, so they stretch to its width.</li>
      <li>{link('row', 'Row')} puts them side by side, 8px apart and centred on the cross axis, and wraps them when they run out of room.</li>
      <li>{link('card', 'Card')} is the surface: a border, the theme's radius, a padded body, and an optional header row and footer.</li>
      <li>{link('text', 'Text')} sets every run of words: body, title, hint, label and mono.</li>
      <li>{link('list', 'List')} holds repeated rows with hairlines between them, and each {link('list-item', 'List item')} spreads its content to both ends.</li>
      <li>{link('kbd', 'Kbd')} draws a key, and {link('visually-hidden', 'Visually hidden')} adds words only screen readers hear.</li>
    </ul>

    <h3>How they nest</h3>
    <p>Work from the outside in. A Card is the surface. A Stack inside it sets the rhythm from top to bottom, Rows inside the Stack put things side by side, and Text sets the words. Repeated rows go in a List rather than a Stack of Rows, so they get list semantics, an item count and the hairlines. The demo is built that way: a Card, a Stack, a Row over a List of small rows, and Text throughout.</p>

    <h3>Spacing</h3>
    <p>Spacing comes from gaps and paddings, not margins. Stack, Row, List and Text reset their element's margin, so nothing collapses or leaks into a neighbour; the one exception is text straight after a title Text, which sits 2px lower. Use a looser gap between groups and a tighter one inside a group, as the demo's 14px and 6px stacks do. The surfaces bring their own padding, 18px in a Card's body and 10px above and below a List item, so don't add more around them. To run content to a card's edges, pass <code>padding=&#123;false&#125;</code>.</p>

    <h3>Elements</h3>
    <p>Each piece renders one element: a <code>div</code> for Stack, Row and Card, a <code>ul</code> and an <code>li</code> for List and List item, a <code>p</code> or a <code>span</code> for Text, a <code>kbd</code> for Kbd and a <code>span</code> for Visually hidden. All but Kbd take <code>as</code> to render a better one, and the look stays the same: Stack and Row a <code>form</code>, <code>nav</code>, <code>section</code>, <code>header</code>, <code>footer</code>, <code>ul</code> or <code>li</code>; Card a <code>section</code>, <code>article</code> or <code>li</code>; Text a heading, a <code>label</code>, a <code>time</code> and more.</p>

    <h3>Refs, attributes and direction</h3>
    <p>Every piece forwards its ref to its root element and passes <code>className</code>, <code>style</code>, <code>id</code>, <code>aria-*</code> and handlers to it, as {link('conventions', 'Conventions')} describes. The styles use flex, grid and logical properties, so under <code>&lt;Slant dir="rtl"&gt;</code> rows, list items and card headers and footers mirror with no extra props.</p>
  </>,
  a11y: [
    'Pick the element for what the content is, with `as`: a `form`, a `nav`, a `section` or `article` named by its heading, an `ol` for steps, a heading for a title.',
    'None of the pieces reorders its children, so the reading order and the Tab order follow the DOM, in either direction.',
    'Lists without bullets lose their list role in Safari\'s VoiceOver. Add `role="list"` to a List, or a Stack or Row rendered `as="ul"`, where the item count matters.',
  ],
  related: ['stack', 'row', 'card', 'text', 'list', 'list-item', 'kbd', 'visually-hidden'],
}

export default page
