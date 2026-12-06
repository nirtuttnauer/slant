import { Button, Row, Separator, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

function Demo() {
  return <Stack gap={14}>
    <Text>Checkpoints are saved every few minutes while a task runs.</Text>
    <Separator />
    <Text>Handoffs carry the goal, what changed, and the next step.</Text>
    <Row gap={12} wrap={false}>
      <Button size="sm" variant="ghost">Edit</Button>
      <Button size="sm" variant="ghost">Duplicate</Button>
      <Separator orientation="vertical" decorative={false} />
      <Button size="sm" variant="ghost" tone="danger">Delete</Button>
    </Row>
    <Stack gap={10}>
      <Button variant="secondary">Continue with a passkey</Button>
      <Separator>or</Separator>
      <Button variant="ghost">Use a one-time code</Button>
    </Stack>
  </Stack>
}

// Separator: a hairline between pieces of content.
const page: DocPage = {
  Demo,
  usage: `import { Row, Separator, Stack, Text } from '@tutn/slant'

// Decorative by default: drawn, not announced.
<Stack><Text>Above</Text><Separator /><Text>Below</Text></Stack>

// Between groups of actions in a row: a vertical rule as tall as the row,
// announced as a separator.
<Row>
  <Button>Edit</Button>
  <Separator orientation="vertical" decorative={false} />
  <Button tone="danger">Delete</Button>
</Row>

// A label in the middle, the line on both sides.
<Separator>or</Separator>`,
  components: ['Separator'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'The ref, className, style and other attributes go on the root div.' },
  ],
  notes: <>
    <p>A decorative separator has <code>role="none"</code>: it draws a line and nothing more, and a label inside it is read as plain text. With <code>decorative={'{false}'}</code> it is a <code>role="separator"</code>, with <code>aria-orientation="vertical"</code> when vertical. A separator's content is hidden from assistive technology, so a labelled one that isn't decorative should also get an <code>aria-label</code>.</p>
    <p>The line is <code>--sl-line</code>, one pixel thick, with no margin of its own: the gap of the Stack or Row around it does the spacing. A vertical separator stretches to its flex parent's height.</p>
  </>,
}

export default page
