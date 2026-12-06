import { useState } from 'react'
import { PermissionMatrix, Stack, Text, type PermissionRow } from '@tutn/slant'
import type { DocPage } from '../types'

const columns = [{ id: 'read', label: 'Read' }, { id: 'create', label: 'Create' }, { id: 'edit', label: 'Edit' }, { id: 'delete', label: 'Delete' }]
const initial: PermissionRow[] = [
  { id: 'issues', label: 'Work items', grants: ['read', 'create', 'edit'] },
  { id: 'views', label: 'Saved views', grants: ['read', 'create'] },
  { id: 'agents', label: 'Agents', grants: ['read'] },
  { id: 'settings', label: 'Settings', grants: ['read'], disabled: true },
]

function Demo() {
  const [rows, setRows] = useState(initial)
  return <Stack gap={16}>
    <PermissionMatrix label="Contributor permissions" columns={columns} rows={rows}
      onPermissionChange={(rowId, columnId, allowed) => setRows(current => current.map(row => row.id === rowId ? { ...row, grants: allowed ? [...row.grants, columnId] : row.grants.filter(id => id !== columnId) } : row))} />
    <Text variant="hint">Interactive example. Settings is locked; changes only update this preview.</Text>
    <PermissionMatrix label="Reviewer permissions · read only" columns={columns} rows={[{ id: 'issues', label: 'Work items', grants: ['read'] }, { id: 'views', label: 'Saved views', grants: ['read'] }]} />
  </Stack>
}
const page: DocPage = {
  Demo,
  components: ['PermissionMatrix'],
  usage: `import { PermissionMatrix } from '@tutn/slant'

<PermissionMatrix label="Contributor permissions"
  columns={[{ id: 'read', label: 'Read' }, { id: 'edit', label: 'Edit' }]}
  rows={rows}
  onPermissionChange={(rowId, columnId, allowed) => {
    setRows(current => current.map(row => row.id === rowId
      ? { ...row, grants: allowed ? [...row.grants, columnId]
        : row.grants.filter(id => id !== columnId) }
      : row))
  }}
/>`,
  notes: <><p>A native table keeps the resource and action headings connected. Supply <code>onPermissionChange</code> for controlled checkboxes; omit it for a readable permission summary. Each row can be locked with <code>disabled</code>.</p><p>This component displays the permissions you supply. Persist changes and enforce access in your application. On narrow screens the table scrolls inside its own keyboard-focusable area.</p></>,
  a11y: ['Checkbox names combine resource and action, and native Space toggles them.', 'Read-only cells announce Allowed or Not allowed. The table has a visible caption and scoped row/column headings.', 'The scroll region takes a tab stop only when its content overflows.'],
  related: ['checkbox', 'table', 'scroll-area'],
}
export default page
