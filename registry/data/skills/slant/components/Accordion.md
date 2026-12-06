# Accordion

A group of disclosures: one open at a time, or several with `multiple`. Every toggle stays in the tab order; Up and Down move between this accordion's toggles (wrapping), Home and End jump to the first and last. Pass `items` for uniform sections, or compose Accordion.Item children.

```tsx
import { Accordion } from '@tutn/slant'
```

- Group: layout. Since 0.7.0, stable.
- Docs: [Accordion](https://tutn.io/lab/slant/docs/accordion)
- Source: [react/src/layout/Accordion.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/layout/Accordion.tsx)

## Usage

```tsx
import { Accordion, Text } from '@tutn/slant'

// Uniform sections: an items array.
const items = [
  { id: 'offline', title: 'Does it work offline?', content: 'Yes, and it syncs when you reconnect.' },
  { id: 'data', title: 'Where is my data stored?', content: 'On your machine, in plain files.' },
  { id: 'sync', title: 'Sync', content: 'Not available yet.', disabled: true },
]

// Uncontrolled: starts from defaultValue (nothing open when omitted).
<Accordion items={items} defaultValue={['offline']} />
// Controlled: you hold the open ids. One at a time unless multiple.
const [open, setOpen] = useState<string[]>([])
<Accordion items={items} value={open} onValueChange={setOpen} />

// One item always open: its toggle can't close it, and says so with aria-disabled.
<Accordion items={items} defaultValue={['offline']} collapsible={false} />

// Rich sections: the compound part, several open at once, in the outline as h2s.
<Accordion multiple heading="h2">
  <Accordion.Item value="shortcuts" title="Keyboard shortcuts">
    <Text>Up and Down move between the toggles.</Text>
  </Accordion.Item>
  <Accordion.Item value="export" title="Export">
    <Text>Markdown, JSON, or a zip of the project folder.</Text>
  </Accordion.Item>
</Accordion>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Accordion`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly AccordionEntry[]` | — | The sections, for uniform content. Leave it out and compose `Accordion.Item`s as children instead. |
| `multiple` | `boolean` | `false` | Lets several items stay open at once. Without it, opening one closes the other. |
| `value` | `string[]` | — | The open items' ids, when controlled. Without `multiple` it holds at most one. |
| `defaultValue` | `string[]` | `[]` | The items open first, when uncontrolled. |
| `onValueChange` | `(value: string[]) => void` | — | Called with the open items' ids whenever an item opens or closes. |
| `collapsible` | `boolean` | `true` | Without `multiple`: whether the open item closes again when its toggle is pressed. When false, one item always stays open, and its toggle says so with `aria-disabled`. |
| `heading` | `AccordionHeading` | `'h3'` | The element wrapping each toggle, so the items sit in the page's outline. An item's own `heading` wins. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `Accordion.Item value` | `string` | **required** | Which item this is: the id the accordion's value carries. |
| `Accordion.Item title` | `ReactNode` | **required** | The toggle's visible text. |
| `Accordion.Item disabled` | `boolean` | — | Takes the item's toggle out of clicks, keys and the tab order. |
| `Accordion.Item heading` | `'h2' \| 'h3' \| 'h4' \| 'div'` | — | The element wrapping this item's toggle; the accordion's heading by default. |
| `Accordion.Item toggleProps` | `ButtonHTMLAttributes` | — | Extra attributes for the toggle button, as on Disclosure. |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the root div, and on each Accordion.Item's own root div. |

## Notes

An item is `{ id, title, content, disabled? }`. The value is always an array of open ids; without `multiple` it holds at most one, and opening an item closes the other. With `collapsible={false}` the open item stays open: its toggle carries `aria-disabled="true"`, stays focusable, and a press does nothing.

Each item is a [Disclosure](https://tutn.io/lab/slant/docs/disclosure), so its toggle sits in a heading (`h3` by default; pick the level that fits the page with `heading`) and controls its panel with `aria-expanded`. Every toggle stays in the tab order. Up and Down move between this accordion's toggles and wrap at the ends; Home and End jump to the first and last. Disabled toggles are skipped, and a nested accordion's toggles keep their own keys.

## Related

- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-accordion`, `sl-accordion-item`, `sl-disclosure-heading`, `sl-disclosure-toggle`.

Tokens its styles read: `--sl-disabled-opacity`, `--sl-font-size-lg`, `--sl-line`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
