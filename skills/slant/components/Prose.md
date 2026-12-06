# Prose

Styles for rendered markdown or HTML. Slant ships no parser: put your renderer's output inside, with `proseComponents` as its element map, or write the elements yourself. The ref, className, style and other attributes go on the root <div>.

```tsx
import { Prose, proseComponents, createProseComponents, ProseCode } from '@tutn/slant'
```

- Group: content. Since 0.16.0, stable.
- Docs: [Prose](https://tutn.io/lab/slant/docs/prose)
- Source: [react/src/content/Prose.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/content/Prose.tsx)

## Usage

```tsx
import ReactMarkdown from 'react-markdown'
import { Kbd, Prose, createProseComponents, proseComponents } from '@tutn/slant'

// A renderer's output, with the element map: fences become CodeBlocks.
<Prose><ReactMarkdown components={proseComponents}>{answer}</ReactMarkdown></Prose>

// Smaller type for a chat answer or a side panel; larger, with the line
// length capped near 70 characters, for an article.
<Prose size="sm"><ReactMarkdown components={proseComponents}>{reply}</ReactMarkdown></Prose>
<Prose size="lg" measure><ReactMarkdown components={proseComponents}>{post}</ReactMarkdown></Prose>

// Any JSX. Take the map's table to get its scrolling wrapper.
const { table: Table } = proseComponents
<Prose size="sm">
  <h3>Shortcuts</h3>
  <p>Press <Kbd>⌘K</Kbd> to search.</p>
  <Table><thead><tr><th>Plan</th><th>Seats</th></tr></thead><tbody><tr><td>Team</td><td>10</td></tr></tbody></Table>
</Prose>

// Your own code fences: the component gets { code, language }.
const components = createProseComponents({ code: ({ code, language }) => <Highlighter code={code} language={language} /> })
<Prose><ReactMarkdown components={{ ...components, img: AssetImage }}>{text}</ReactMarkdown></Prose>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Prose`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | The type scale: `sm` for chat answers and side panels, `md` for body text, `lg` for articles. Headings, spacing, code and tables follow it. |
| `measure` | `boolean` | `false` | Caps the line length near 70 characters, for long reading. |

### `proseComponents`

No props of its own: it takes the attributes of the element it renders.

### `createProseComponents`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `ComponentType<ProseCodeProps>` | — |  |

### `ProseCode`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `string` | **required** | The fenced block's text, without its final line break. |
| `language` | `string` | — | The fence's language (`ts` for a block opened with ```ts), when it names one. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes reach the root <div class="sl-prose">. |

## Notes

### The element map

`proseComponents` is an element map for any renderer with a `components` prop, such as react-markdown or MDX. `createProseComponents(options)` builds one; `proseComponents` is `createProseComponents({ code: ProseCode })`. Every entry drops the `node` prop react-markdown passes and sends every other attribute to its element. Spread it to replace an entry, as the site does with its own images.

- `pre`, a fenced block: reads the language from its `code` child’s `language-*` class and the text without its final line break, and renders `options.code` with `{ code, language }`. `ProseCode` draws a CodeBlock with a copy button. Without `options.code`, a plain `pre.sl-prose-pre` keeps the code element, its class and any spans a highlighting plugin added.
- `code`, inline: `code.sl-prose-code`.
- `table`: inside `div.sl-prose-table`, which scrolls it sideways, drawn in Table’s look.
- `kbd`: Kbd. `hr`: Separator, not decorative. `img`: `loading="lazy"` and `decoding="async"`. `input`: a task box, disabled, `.sl-prose-check`. `a`: unchanged, but for `rel="noreferrer"` on a new tab.

Slant ships no parser, and nothing in Prose depends on one; there is no remark-gfm here either, so markdown tables and task lists need your renderer’s plugin. The map’s type, `ProseComponents`, is assignable to react-markdown’s `components`.

### Styling bare elements

This is the one place Slant styles elements without its classes, since rendered markdown has none: paragraphs, headings h1 to h6, lists (nested and task lists), quotes, inline code and plain code blocks, tables, images, rules, `dl`, `details` and `figure`. Every such rule reaches only inside a Slant root and has no specificity, so any class of your own wins. None of them reaches into a Slant component inside the prose: an element with an `sl-*` class (other than Prose’s own `sl-prose-*`) and everything inside it keep their own look, so a CodeBlock, Kbd, Table or Separator measures the same in Prose as outside it. A component’s root still takes its place in the flow.

Blocks are spaced from their siblings, more above a heading and less under one, so the first and last have no outer margin and Prose sits flush in whatever holds it. A Prose inside a Slant component that is itself inside a Prose is left unstyled; nest Prose directly, or not at all.

### Sizes

`size` picks the type scale: `sm` (13 px text) for chat answers and side panels, `md` (14 px) for body text, `lg` (18 px) for articles. Headings, spacing, code and tables follow it. `measure` caps the line length near 70 characters.

### On the site

The site’s Markdown renders `<Prose className="markdown-content">` with `createProseComponents()`, the plain code default: its pages sit outside a Slant root, so Prose’s rules don’t apply there and the site’s own stylesheet draws the text. Prose imports nothing but React, Kbd and Separator, so it costs the site’s first load almost nothing.

### Direction

Lists and quotes indent from the inline start, so under `dir="rtl"` they indent from the right, the quote’s hairline moves to the right, and a task box hangs on the right. Code stays left to right.

## Related

- [Kbd](Kbd.md): A keyboard key or shortcut hint; the key goes in its children.

## Styles

Classes: `sl-prose`, `sl-prose-check`, `sl-prose-hr`, `sl-prose-table`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-bg`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-font-mono`, `--sl-font-size-2xl`, `--sl-font-size-lg`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xl`, `--sl-font-size-xs`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-prose-flow`, `--sl-prose-h1`, `--sl-prose-h2`, `--sl-prose-h3`, `--sl-prose-item`, `--sl-prose-section`, `--sl-prose-small`, `--sl-prose-text`, `--sl-prose-tight`, `--sl-radius`, `--sl-radius-small`, `--sl-space-2xl`, `--sl-space-2xs`, `--sl-space-3xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xl`, `--sl-space-xs`, `--sl-surface`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
