import { useState } from 'react'
import { Button, Receipt, Slant, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const items = [
  { id: 'prints', label: 'Field notes', value: '3 × $8' },
  { id: 'pencil', label: 'Graphite pencil', value: '$4' },
  { id: 'delivery', label: 'Studio pickup', value: 'Included' },
]

function Demo() {
  const [saved, setSaved] = useState(false)
  return <Stack gap={16}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', alignItems: 'start', gap: 24 }}>
      <Receipt title="Field Supply" caption="Order 0042" description="Collected at the studio" items={items} total="$28.00"
        footer={<><Button variant="primary" onClick={() => setSaved(true)}>{saved ? 'Saved' : 'Save receipt'}</Button><Text variant="hint" style={{ textAlign: 'center' }}>Illustrative order</Text></>} />
      <Slant theme="paper">
        <Receipt title="Studio Pass" caption="Day ticket" description="One space to make something" items={[
          { id: 'desk', label: 'Workspace', value: '1 day' },
          { id: 'tools', label: 'Shared tools', value: 'Included' },
          { id: 'hours', label: 'Hours', value: '09:00–18:00' },
        ]} total="$32.00" footer={<Text variant="hint" style={{ textAlign: 'center' }}>Illustrative day pass</Text>} />
      </Slant>
    </div>
    <Text variant="hint" aria-live="polite">{saved ? 'Receipt marked as saved for this demo.' : 'The first receipt follows the selected theme; the second uses Paper.'}</Text>
  </Stack>
}

const page: DocPage = {
  Demo,
  usage: `import { Button, Receipt, Slant } from '@tutn/slant'

<Receipt
  title="Field Supply"
  caption="Order 0042"
  description="Collected at the studio"
  items={[
    { id: 'notes', label: 'Field notes', value: '3 × $8' },
    { id: 'pencil', label: 'Graphite pencil', value: '$4' },
  ]}
  total="$28.00"
  footer={<Button onClick={saveReceipt}>Save receipt</Button>}
/>

// A paper receipt inside a darker page.
<Slant theme="paper">
  <Receipt title="Studio Pass" items={passItems} total="$32.00" />
</Slant>`,
  components: ['Receipt'],
  props: [
    { name: '…rest', type: "Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'>", description: 'className, style, aria attributes and the ref go on the root article.' },
  ],
  notes: <>
    <h3>Paper, ink and a torn edge</h3>
    <p>Receipt presents a compact statement: an order, a ticket, a plan or a list of services. The numbered rows, dotted leaders and dashed rules use Slant's monospace type and theme tokens. The bottom edge is transparent, so any background beneath the receipt shows through the notches.</p>
    <h3>Content and actions</h3>
    <p>Pass stable <code>id</code> values with the <code>items</code>. Labels and values accept React content, and a row can omit its value. <code>total</code> adds a summary with <code>totalLabel</code>, which defaults to “Total”. Receipt displays the values you supply; it does not calculate prices or process payments. Use <code>footer</code> for a real button, link or supporting note.</p>
    <h3>Layout</h3>
    <p>The receipt fills its container. Labels and values wrap within narrow columns; long references can break instead of pushing the page sideways. Wrap it in a nested <code>Slant</code> root for a different paper and ink theme. Only the paper layer is masked, so action focus rings remain visible.</p>
  </>,
  a11y: [
    'The root is an article named by its heading; line items are an ordered list and the total is a description list.',
    'Printed line numbers and dotted leaders are decorative. Footer buttons and links keep their normal keyboard behavior.',
  ],
  related: ['card', 'plan-picker', 'theming'],
}

export default page
