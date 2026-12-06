import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { PermissionMatrix, type PermissionRow } from '@tutn/slant'
import { expect, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const columns = [{ id: 'read', label: 'Read' }, { id: 'edit', label: 'Edit' }]
const rows: PermissionRow[] = [{ id: 'issues', label: 'Work items', grants: ['read'] }, { id: 'locked', label: 'Settings', grants: ['read'], disabled: true }]
const meta = {
  title: 'Slant/Data/PermissionMatrix',
  component: PermissionMatrix,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Permissions', columns, rows },
} satisfies Meta<typeof PermissionMatrix>
export default meta
type Story = StoryObj<typeof meta>
export const Playground: Story = {}
function Editable() {
  const [value, setValue] = useState(rows)
  return <PermissionMatrix label="Permissions" columns={columns} rows={value} onPermissionChange={(rowId, columnId, on) => setValue(current => current.map(row => row.id === rowId ? { ...row, grants: on ? [...row.grants, columnId] : row.grants.filter(id => id !== columnId) } : row))} />
}
export const Keyboard: Story = { render: () => <Editable />, play: async ({ canvasElement }) => {
  const c = within(canvasElement)
  const control = c.getByRole('checkbox', { name: 'Work items: Edit' })
  control.focus()
  await userEvent.keyboard(' ')
  await expect(control).toBeChecked()
  await userEvent.keyboard(' ')
  await expect(control).not.toBeChecked()
  await expect(c.getByRole('checkbox', { name: 'Settings: Edit' })).toBeDisabled()
} }
export const Empty: Story = { args: { rows: [] } }
export const Narrow: Story = { render: args => <div style={{ width: 220 }}><PermissionMatrix {...args} /></div>, play: async ({ canvasElement }) => {
  const area = within(canvasElement).getByRole('region', { name: 'Permissions' })
  await expect(area).toHaveAttribute('tabindex', '0')
} }
export const DocsDemo = docsDemo('permission-matrix')
