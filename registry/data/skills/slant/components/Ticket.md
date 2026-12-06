# Ticket

Two paper panels share a perforated seam with genuinely transparent notches.

```tsx
import { Ticket } from '@tutn/slant'
```

- Group: media. Since 0.14.0, stable.
- Docs: [Ticket](https://tutn.io/lab/slant/docs/ticket)
- Source: [react/src/media/Ticket.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/media/Ticket.tsx)

## Usage

```tsx
import { Button, Gradient, Ticket } from '@tutn/slant'

<Ticket
  media={<Gradient variant="columns" running={false} style={{ height: '100%' }} />}
  footer={<><span>SL / 024</span><Button onClick={save}>Save ticket</Button></>}
>
  <h3>Field notes</h3>
  <p>A small space for the ideas worth another look.</p>
</Ticket>

// An image can carry the visual. Give it useful alt text, or alt="" if decorative.
<Ticket media={<img src="/project.webp" alt="A notebook open on a desk" />}>
  <h3>Notes from the studio</h3>
  <a href="/projects/notes">Read the project</a>
</Ticket>

// The footer accepts your own code, barcode image or metadata.
<Ticket footer={<img src="/ticket-code.svg" alt="Ticket SL024 barcode" />}>
  <h3>Studio visit</h3>
</Ticket>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Ticket`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `media` | `ReactNode` | — | The visual at the inline start. It moves above the content in narrow containers. |
| `footer` | `ReactNode` | — | An optional row below the content, for a code, metadata, barcode or actions. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | Native attributes, className, style and the ref reach the outer container. Children fill the main panel. |

## Notes

### A seam between two panels

The visual takes one third of the width and the content takes the rest. A perforated seam and circular cutouts separate them. The cutouts are transparent masks, so they reveal the real background beneath the ticket, including images and gradients. With no `media`, the ticket is a single panel without a seam.

### Small spaces

Below 480px of available width, the visual moves above the content and the cutouts move to the horizontal join. This follows the ticket's container, including a narrow column on a wide screen. Text wraps and the footer can break onto a second row.

### Composition

Use `media` for an image, a still gradient or your own artwork, and `footer` for actions or metadata. A barcode belongs in that slot when needed; Ticket does not invent a scannable code. Keep meaningful alt text on a supplied barcode image and the code in readable text nearby.

### Accessibility

The ticket is a plain container with no forced role or click behaviour. Give its content a real heading and use native links or buttons for actions. Only the paper shape is decorative; the media and content keep the semantics you supply.

## Related

- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Gradient](Gradient.md): CSS draws the basic fields; the ribbon adds a shaded surface when available.

## Styles

Classes: `sl-ticket`, `sl-ticket-body`, `sl-ticket-content`, `sl-ticket-footer`, `sl-ticket-layout`, `sl-ticket-media`.

Tokens its styles read: `--sl-line`, `--sl-line-strong`, `--sl-radius-large`, `--sl-surface`, `--sl-surface-2`, `--sl-text`, `--sl-ticket-body-edge`, `--sl-ticket-media-edge`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
