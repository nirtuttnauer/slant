# PageHeader

The top of an app page: an optional breadcrumb, then the eyebrow, title and description in an <hgroup> beside the actions, then whatever sits under them. A plain div, not a <header>: at the top level a header is a banner landmark, and the app's own header already is one.

```tsx
import { PageHeader } from '@tutn/slant'
```

- Group: layout. Since 0.18.0, stable.
- Docs: [Page header](https://tutn.io/lab/slant/docs/page-header)
- Source: [react/src/layout/PageHeader.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/layout/PageHeader.tsx)

## Usage

```tsx
import { Breadcrumb, Button, PageHeader, Segmented } from '@tutn/slant'

// The page's own header: an h1 with an eyebrow, a description and actions.
<PageHeader eyebrow="Workspace at a glance" title="Overview"
  description="Live content and team activity in Moss."
  actions={<Button variant="primary">New entry</Button>} />

// With the path above it, and the save state as the breadcrumb's status.
// Keep status defined ('' while there's nothing to say) so the live region
// exists before its first message.
<PageHeader breadcrumb={<Breadcrumb items={path} status={saving ? 'Saving…' : saved ? 'Saved' : ''} />}
  title={entry.title} actions={<Button onClick={save}>Save</Button>} />

// Children go under the description: a view switch, filters, badges.
<PageHeader title="Content" description="Every entry in every type.">
  <Segmented options={views} value={view} onValueChange={setView} label="View" />
</PageHeader>

// A header inside a section or a pane takes a lower level, and a smaller title.
<PageHeader level={2} title="Delivery tokens" actions={<Button size="sm">Create token</Button>} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `PageHeader`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `ReactNode` | **required** | The page's name, rendered as the heading (`h1` unless `level` says otherwise). |
| `eyebrow` | `ReactNode` | — | A short line above the title in the label style: the section the page belongs to, or what it is ("Workspace at a glance"). It's part of the heading group, not of the heading's name. |
| `description` | `ReactNode` | — | A sentence or two under the title, muted. Text renders as a paragraph in the heading group; anything else (a Row of Badges, say) as a div after it. |
| `actions` | `ReactNode` | — | The page's actions, at the inline end of the title: Buttons, a SplitButton or a Menu. They wrap under the text when the header is narrower than 36rem. |
| `breadcrumb` | `ReactNode` | — | A Breadcrumb above the heading, with its `status` if the page has one. |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `1` | The heading's level. Use 1 for the page's own header, and a lower level for a header inside a page section or a pane. |
| `children` | `ReactNode` | — | Content under the description: a Segmented view switch, a FilterBar, Badges. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the root div. The root sets data-level. |

## Notes

### Structure

The root is a `div.sl-page-header`, not a `<header>`: at the top level of a page a header element is a banner landmark, and the app's own top bar already is one. Inside it, the breadcrumb (`.sl-page-header-breadcrumb`) comes first, then a row with the text and the actions, then the children (`.sl-page-header-extra`). The text is an `<hgroup>`: the eyebrow as a paragraph, the title as the heading, and a text description as a paragraph. A description that isn't text, a Row of badges say, is a div right after the hgroup, in the same column, since an hgroup holds only paragraphs and its heading.

### Heading level

`level` picks the heading element, `h1` by default, and the title's size: 22px at level 1, 18px at level 2, 14px from level 3 down, steps of the type scale. Use one level-1 header per page, and lower levels for headers inside sections, panes and dialogs. The size is `--sl-page-header-title-size` on the root, so a page can set its own.

### Narrow

The root is a container query. Narrower than 36rem, the actions leave the end of the title and wrap onto a line of their own under the text, from the inline start. The header measures itself, not the window, so it lays out the same in a split pane as on a phone. The title wraps (long words break), the description stops at about 70 characters a line, and the actions wrap among themselves.

### Breadcrumb and status

Pass a [Breadcrumb](https://tutn.io/lab/slant/docs/breadcrumb) as `breadcrumb`; its `status` is the place for the page's state, “Saving…” and “Saved”, announced politely as it changes. Give the breadcrumb a `label` of its own when the page has another one.

## Related

- [Breadcrumb](Breadcrumb.md): The path to the current page (APG breadcrumb): a named <nav> around an ordered list.
- [Button](Button.md): A clickable control in three variants, five tones and three sizes.
- [Segmented](Segmented.md): A radiogroup of options: a click or the arrow keys choose (selection follows focus, and Left and Right swap under RTL), and Tab reaches only the chosen one.

## Styles

Classes: `sl-page-header`, `sl-page-header-actions`, `sl-page-header-breadcrumb`, `sl-page-header-description`, `sl-page-header-extra`, `sl-page-header-eyebrow`, `sl-page-header-row`, `sl-page-header-text`, `sl-page-header-title`.

Tokens its styles read: `--sl-font-mono`, `--sl-font-size-2xl`, `--sl-font-size-lg`, `--sl-font-size-xl`, `--sl-font-size-xs`, `--sl-muted`, `--sl-page-header-title-size`, `--sl-space-2xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-xs`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
