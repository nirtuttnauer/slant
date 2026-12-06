# BrandField

A still embossed pixel: no client measurement or animation is needed.

```tsx
import { BrandField } from '@tutn/slant'
```

- Group: media. Since 0.14.0, stable.
- Docs: [Brand field](https://tutn.io/lab/slant/docs/brand-field)
- Source: [react/src/media/BrandField.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/media/BrandField.tsx)

## Usage

```tsx
import { BrandField } from '@tutn/slant'

// A quiet closing surface, using the current theme.
<BrandField />

// Keep only the embossed pixel.
<BrandField guides={false} />

// Quiet Mark: a charcoal field with a larger mark.
<BrandField className="quiet-mark" />

.quiet-mark {
  --sl-bg: #111113;
  --sl-text: #f1f1f3;
  --sl-brand-field-height: 28rem;
  --sl-brand-field-mark-size: 80px;
}

// Only name the artwork when the image itself matters to the page.
<BrandField label="An embossed Slant pixel and its construction lines" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `BrandField`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `guides` | `boolean` | `true` | Faint construction lines extending from the centre mark. |
| `label` | `string` | — | Names the artwork as an image; omitted, it is hidden decoration. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `Omit<HTMLAttributes<HTMLDivElement>, 'children'>` | — | className, style, attributes and the ref go on the root div. Keep page content in sibling elements. |

## Notes

### A quiet closing surface

BrandField draws Slant's slanted pixel with faint horizontal, vertical and diagonal construction lines. Quiet Mark pairs it with a charcoal background. Use it beneath footer links, after a section, or as a standalone brand illustration. It is a separate decorative surface; headings and links belong beside it.

### Colour and sizing

The field uses `--sl-bg` and `--sl-text` from its theme. Set them on the component for a custom surface. `--sl-brand-field-height` defaults to `24rem`, and `--sl-brand-field-mark-size` defaults to `72px`. A regular CSS height also works. On narrow screens the outer lines crop while the central mark keeps its size.

### Guides and accessibility

Set `guides={false}` to show the embossed mark alone. The artwork is hidden from screen readers by default and contains no focusable elements. A `label` exposes it as a named image when needed.

### Motion

The field is still: there is no pointer tracking, automatic animation or reduced-motion alternative to configure.

## Styles

Classes: `sl-brand-field`, `sl-brand-field-guides`, `sl-brand-field-mark`.

Tokens its styles read: `--sl-bg`, `--sl-brand-field-height`, `--sl-brand-field-mark-size`, `--sl-slant`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
