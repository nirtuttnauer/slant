# Receipt

Only the paper layer is masked, so links and their focus rings stay intact.

```tsx
import { Receipt } from '@tutn/slant'
```

- Group: media. Since 0.14.0, stable.
- Docs: [Receipt](https://tutn.io/lab/slant/docs/receipt)
- Source: [react/src/media/Receipt.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/media/Receipt.tsx)

## Usage

```tsx
import { Button, Receipt, Slant } from '@tutn/slant'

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
</Slant>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Receipt`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | **required** | The receipt's heading and default accessible name. |
| `caption` | `ReactNode` | — | A short reference, date or category above the heading. |
| `description` | `ReactNode` | — |  |
| `items` | `readonly ReceiptItem[]` | **required** | Numbered lines, with optional values aligned at the end. |
| `total` | `ReactNode` | — | A summary value beneath the lines. |
| `totalLabel` | `ReactNode` | `messages.receiptTotal` | Names the summary value. |
| `footer` | `ReactNode` | — | Actions or a note below the summary. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `Omit<HTMLAttributes<HTMLElement>, 'title' \| 'children'>` | — | className, style, aria attributes and the ref go on the root article. |

## Notes

### Paper, ink and a torn edge

Receipt presents a compact statement: an order, a ticket, a plan or a list of services. The numbered rows, dotted leaders and dashed rules use Slant's monospace type and theme tokens. The bottom edge is transparent, so any background beneath the receipt shows through the notches.

### Content and actions

Pass stable `id` values with the `items`. Labels and values accept React content, and a row can omit its value. `total` adds a summary with `totalLabel`, which defaults to “Total”. Receipt displays the values you supply; it does not calculate prices or process payments. Use `footer` for a real button, link or supporting note.

### Layout

The receipt fills its container. Labels and values wrap within narrow columns; long references can break instead of pushing the page sideways. Wrap it in a nested `Slant` root for a different paper and ink theme. Only the paper layer is masked, so action focus rings remain visible.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Slant](Slant.md): The themed root.

## Styles

Classes: `sl-receipt`, `sl-receipt-caption`, `sl-receipt-description`, `sl-receipt-footer`, `sl-receipt-header`, `sl-receipt-item`, `sl-receipt-items`, `sl-receipt-label`, `sl-receipt-leader`, `sl-receipt-number`, `sl-receipt-pixel`, `sl-receipt-title`, `sl-receipt-total`, `sl-receipt-value`.

Tokens its styles read: `--sl-accent`, `--sl-font-mono`, `--sl-font-size-2xl`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xl`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-slant`, `--sl-space-lg`, `--sl-space-sm`, `--sl-space-xl`, `--sl-space-xs`, `--sl-surface`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
