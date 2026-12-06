import { forwardRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { Checkbox } from '../forms/Checkbox'
import { ScrollArea } from '../layout/ScrollArea'
import { CheckIcon, MinusIcon } from '../icons'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import { useSlant } from '../internal'

export type PermissionColumn = { id: string; label: string }
export type PermissionRow = { id: string; label: string; grants: readonly string[]; disabled?: boolean }
export type PermissionMatrixProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange'> & {
  /** A visible table caption. */
  label: string
  /** Permission actions, in display order. */
  columns: readonly PermissionColumn[]
  /** Resources and the action ids allowed on each. */
  rows: readonly PermissionRow[]
  /** Makes the matrix editable. Update rows yourself when a checkbox changes. */
  onPermissionChange?: (rowId: string, columnId: string, allowed: boolean) => void
  /** Disables editing without changing the displayed grants. */
  disabled?: boolean
}

export const PermissionMatrix = forwardRef<HTMLDivElement, PermissionMatrixProps>(function PermissionMatrix(
  { label, columns, rows, onPermissionChange, disabled = false, className, ...rest }, ref,
) {
  const { messages } = useSlant()
  return <ScrollArea ref={ref} orientation="horizontal" fade={false} label={label} className={cx('sl-permission-matrix', className)} {...rest}>
    <table>
      <caption>{label}</caption>
      <thead><tr><th scope="col">{messages.permissionResource}</th>{columns.map(column => <th key={column.id} scope="col">{column.label}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row.id}>
        <th scope="row">{row.label}</th>
        {columns.map(column => {
          const allowed = row.grants.includes(column.id)
          return <td key={column.id}>{onPermissionChange
            ? <Checkbox checked={allowed} disabled={disabled || row.disabled} aria-label={`${row.label}: ${column.label}`} onCheckedChange={next => onPermissionChange(row.id, column.id, next)} />
            : <span className="sl-permission-state" data-allowed={allowed ? '' : undefined}>
              {allowed ? <CheckIcon size={16} aria-hidden="true" /> : <MinusIcon size={16} aria-hidden="true" />}
              <VisuallyHidden>{allowed ? messages.permissionAllowed : messages.permissionDenied}</VisuallyHidden>
            </span>}
          </td>
        })}
      </tr>)}</tbody>
    </table>
    {!rows.length && <p className="sl-permission-empty">{messages.chartEmpty}</p>}
  </ScrollArea>
})
