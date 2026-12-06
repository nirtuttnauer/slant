# PermissionMatrix

A readable or editable table of permissions, with native checkboxes.

```tsx
import { PermissionMatrix } from '@tutn/slant'
```

- Group: data. Since 0.14.0, stable.
- Docs: [Permission matrix](https://tutn.io/lab/slant/docs/permission-matrix)
- Source: [react/src/data/PermissionMatrix.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/PermissionMatrix.tsx)

## Usage

```tsx
import { PermissionMatrix } from '@tutn/slant'

<PermissionMatrix label="Contributor permissions"
  columns={[{ id: 'read', label: 'Read' }, { id: 'edit', label: 'Edit' }]}
  rows={rows}
  onPermissionChange={(rowId, columnId, allowed) => {
    setRows(current => current.map(row => row.id === rowId
      ? { ...row, grants: allowed ? [...row.grants, columnId]
        : row.grants.filter(id => id !== columnId) }
      : row))
  }}
/>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `PermissionMatrix`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | **required** | A visible table caption. |
| `columns` | `readonly PermissionColumn[]` | **required** | Permission actions, in display order. |
| `rows` | `readonly PermissionRow[]` | **required** | Resources and the action ids allowed on each. |
| `onPermissionChange` | `(rowId: string, columnId: string, allowed: boolean) => void` | — | Makes the matrix editable. Update rows yourself when a checkbox changes. |
| `disabled` | `boolean` | `false` | Disables editing without changing the displayed grants. |

## Notes

A native table keeps the resource and action headings connected. Supply `onPermissionChange` for controlled checkboxes; omit it for a readable permission summary. Each row can be locked with `disabled`.

This component displays the permissions you supply. Persist changes and enforce access in your application. On narrow screens the table scrolls inside its own keyboard-focusable area.

## Styles

Classes: `sl-permission-empty`, `sl-permission-matrix`, `sl-permission-state`.

Tokens its styles read: `--sl-accent`, `--sl-font-size-lg`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-line`, `--sl-muted`, `--sl-radius`, `--sl-space-lg`, `--sl-space-md`, `--sl-surface`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
