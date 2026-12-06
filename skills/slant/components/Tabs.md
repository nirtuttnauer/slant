# Tabs

Tabs with automatic activation: the arrows select as they move, Home and End jump, an indicator slides to the selected tab and the panel animates in. Pass `items` for uniform tabs, or compose Tabs.List, Tabs.Tab and Tabs.Panel.

```tsx
import { Tabs } from '@tutn/slant'
```

- Group: navigation. Since 0.1.0, stable.
- Docs: [Tabs](https://tutn.io/lab/slant/docs/tabs)
- Source: [react/src/navigation/Tabs.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/navigation/Tabs.tsx)

## Usage

```tsx
import { Badge, Tabs } from '@tutn/slant'

// Uniform tabs: an items array.
const items = [
  { id: 'overview', label: 'Overview', content: <Overview /> },
  { id: 'activity', label: 'Activity', content: <Activity /> },
  { id: 'files', label: 'Files', content: <Files />, disabled: true },
] as const

// Uncontrolled: starts at defaultValue (the first enabled tab when omitted).
<Tabs items={items} defaultValue="overview" label="Task details" />
// Controlled: you hold the value.
<Tabs items={items} value={tab} onValueChange={setTab} label="Task details" />

// Rich tabs: the compound parts, here as a column beside the panels.
<Tabs defaultValue="activity" orientation="vertical">
  <Tabs.List label="Task details">
    <Tabs.Tab value="overview">Overview</Tabs.Tab>
    <Tabs.Tab value="activity">Activity <Badge mono>3</Badge></Tabs.Tab>
  </Tabs.List>
  <Tabs.Panel value="overview"><Overview /></Tabs.Panel>
  <Tabs.Panel value="activity"><Activity /></Tabs.Panel>
</Tabs>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Tabs`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly TabItem<T>[]` | — | The tabs and their panels, for uniform content. Leave it out and compose `Tabs.List`, `Tabs.Tab` and `Tabs.Panel` as children instead. |
| `value` | `T` | — | The selected tab, when controlled. A value that names no tab shows the first enabled one. |
| `defaultValue` | `T` | `the first enabled tab` | The tab selected first, when uncontrolled. |
| `onValueChange` | `(value: T) => void` | — | Called with the tab's value when the user selects another tab. |
| `label` | `string` | — | The tablist's accessible name. With `items` it names the list Tabs renders; in the compound form `Tabs.List`'s own `label` wins. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | A row of tabs over the panels (left and right arrows, swapped under RTL), or a column beside them (up and down arrows). |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `Tabs.List label` | `string` | — | The tablist's accessible name; falls back to the root's label. |
| `Tabs.Tab value` | `string` | **required** | Which tab this is; the Tabs.Panel with the same value is its panel. |
| `Tabs.Tab disabled` | `boolean` | — | Takes the tab out of clicks and arrow keys. |
| `Tabs.Panel value` | `string` | **required** | The Tabs.Tab this panel belongs to. |
| `…rest` | `HTMLAttributes` | — | className, style, other attributes and the ref go on each part's own element: the root div, the tablist div, the tab button and the panel div. |

## Notes

An item is `{ id, label, content, disabled? }`; the ids type `value` and `onValueChange`. Activation is automatic: the arrows select as they move, and skip disabled tabs. In a row, left and right swap under right-to-left text; in a column, up and down move.

Every panel stays mounted, so its state survives a tab switch, and the unselected ones are `hidden`. The indicator follows the selected tab whenever the list or a tab changes size.

## Keyboard

| Keys | Does |
| --- | --- |
| ← / → | moves between tabs |
| Home / End | jumps to the first or last tab |

## Accessibility

- The selected tab is the only tab stop; the panel is labelled by its tab.

## Related

- [Badge](Badge.md): A small static label: a status, a count, a version.

## Lab recipes

- [Tabs](https://tutn.io/lab/tabs): A tab list with an indicator that slides under the selected tab. SwiftUI twin: `TabsShowcase`.
- [Task list](https://tutn.io/lab/task-list): Aftur's task list: scope tabs with counts, search, grouping by status, and a status menu on every row. SwiftUI twin: `TaskList`.

## Styles

Classes: `sl-tab`, `sl-tab-indicator`, `sl-tablist`, `sl-tabpanel`, `sl-tabs`.

Tokens its styles read: `--sl-accent`, `--sl-disabled-opacity`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-font-size-md`, `--sl-line`, `--sl-muted`, `--sl-space-3xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
