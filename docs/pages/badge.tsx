import { Badge, List, ListItem, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

// Every tone, the mono variant for numbers, and badges where they usually sit: at the end of a row.
function Demo() {
  return <Stack gap={14}>
    <Row><Badge>Draft</Badge><Badge tone="accent" pixel>New</Badge><Badge tone="success">Shipped</Badge><Badge tone="warning">Beta</Badge><Badge tone="danger">Failed</Badge></Row>
    <Row><Badge mono tone="success">+12.4%</Badge><Badge mono tone="danger">−18%</Badge><Badge mono tone="accent">3 new</Badge><Badge mono>v0.4.0</Badge></Row>
    <List>
      <ListItem><Text>Persist checkpoints</Text><Badge tone="success" pixel>Shipped</Badge></ListItem>
      <ListItem><Text>Review bot</Text><Badge tone="warning" pixel>Beta</Badge></ListItem>
      <ListItem><Text>Offline sync</Text><Badge>Planned</Badge></ListItem>
    </List>
  </Stack>
}

// Badge: a small static label in a tone.
const page: DocPage = {
  Demo,
  usage: `import { Badge } from '@tutn/slant'

<Badge>Draft</Badge>                     // neutral: muted text in a hairline box
<Badge tone="success">Shipped</Badge>
<Badge tone="accent" pixel>New</Badge>   // accent also tints the background

// mono: 11px monospace, for numbers, deltas and versions.
<Badge mono tone="success">+12.4%</Badge>
<Badge mono>v0.4.0</Badge>`,
  components: ['Badge'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, aria-* and every other attribute go on the <span>, and a ref reaches it.' },
  ],
  a11y: [
    'A badge is a `<span>` with no role: screen readers read its text in line with the content around it.',
    'The tone is colour only. Put the meaning in the words ("Failed", not a red "!"), so the badge reads the same without colour.',
    'The `pixel` is decorative (`aria-hidden`).',
    'Every tone holds 4.5:1 against the theme\'s background and surfaces, and accent against its own tint, in every theme.',
  ],
  notes: <p>Badge or Chip? A badge is a static label: a version, a count, a status word. A <a href="/lab/slant/docs/chip">Chip</a> shows a live state with a moving indicator, and becomes a button when you give it an <code>onClick</code>.</p>,
  related: ['chip', 'pixel', 'text', 'list-item'],
}

export default page
