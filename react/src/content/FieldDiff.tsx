import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'
import { FieldReset, safeId, useControllableState, useSlant, type SlantMessages } from '../internal'
// Straight from their files, not the group indexes, so the groups never import each other.
import { Switch } from '../controls/Switch'
import { Badge } from '../primitives/Badge'
import { VisuallyHidden } from '../primitives/VisuallyHidden'
import type { Tone } from '../theme'

/** What happened to a field between the two versions. */
export type FieldDiffChange = 'added' | 'removed' | 'changed' | 'unchanged'

export type FieldDiffField = {
  /** A stable, unique key for the field. */
  id: string
  /** The field's name, the row's header. */
  label: ReactNode
  /** The old value. Missing (undefined or null) for a field the new version added. */
  before?: ReactNode
  /** The new value. Missing (undefined or null) for a field the new version removed. */
  after?: ReactNode
  /**
   * What happened to the field. Without it: a missing `before` is added, a
   * missing `after` removed, two strings, numbers or booleans compare with
   * `Object.is`, and anything else counts as changed, so pass it when the
   * values are elements.
   */
  change?: FieldDiffChange
}

export type FieldDiffProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The fields, in order: `{ id, label, before?, after?, change? }`. */
  fields: readonly FieldDiffField[]
  /**
   * The table's caption, which names it for screen readers and is visually
   * hidden. Required unless `aria-labelledby` points at a heading you show.
   */
  label?: string
  /** Whether unchanged fields are hidden. Pass it to control them; leave it out to let the component keep its own. */
  hideUnchanged?: boolean
  /** Whether unchanged fields start hidden when uncontrolled. */
  defaultHideUnchanged?: boolean
  /** Called with the next state when the Switch flips it. */
  onHideUnchangedChange?: (hide: boolean) => void
  /** Shows a "Hide unchanged" Switch (`messages.diffHideUnchanged`) above the table. */
  toggle?: boolean
  /**
   * The old version's column header, and its label on a stacked row.
   * @default messages.before
   */
  beforeLabel?: string
  /**
   * The new version's column header, and its label on a stacked row.
   * @default messages.after
   */
  afterLabel?: string
}

const scalar = (value: unknown): value is string | number | boolean =>
  typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
const missing = (value: unknown) => value === undefined || value === null

// The field's change: given, or worked out from its two sides.
function changeOf({ before, after, change }: FieldDiffField): FieldDiffChange {
  if (change) return change
  if (missing(before)) return missing(after) ? 'unchanged' : 'added'
  if (missing(after)) return 'removed'
  if (scalar(before) && scalar(after)) return Object.is(before, after) ? 'unchanged' : 'changed'
  return 'changed'
}

const tones: Record<FieldDiffChange, Tone> = { added: 'success', removed: 'danger', changed: 'accent', unchanged: 'neutral' }
const word = (change: FieldDiffChange, messages: SlantMessages) => ({
  added: messages.diffAdded, removed: messages.diffRemoved, changed: messages.diffChanged, unchanged: messages.diffUnchanged,
})[change]

// Two versions of a record, field by field: a table with a row header per
// field, its before and after values and a Badge saying what changed. Unchanged
// rows can be hidden, from a Switch above the table or by the caller; in a
// narrow container each row stacks into a block. The ref, className, style and
// other attributes go on the root div; aria-label, aria-labelledby and
// aria-describedby go on the table they describe.
export const FieldDiff = forwardRef<HTMLDivElement, FieldDiffProps>(function FieldDiff({
  fields, label, hideUnchanged, defaultHideUnchanged = false, onHideUnchangedChange, toggle = false, beforeLabel, afterLabel,
  'aria-label': ariaLabel, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, className, ...rest
}, ref) {
  const { messages } = useSlant()
  const id = safeId(useId(), 'field-diff')
  const [hide, setHide] = useControllableState({ value: hideUnchanged, defaultValue: defaultHideUnchanged, onChange: onHideUnchangedChange })
  const rows = fields.map(field => ({ field, change: changeOf(field) }))
  const shown = hide ? rows.filter(row => row.change !== 'unchanged') : rows
  const hidden = rows.length - shown.length
  const sides = { before: beforeLabel ?? messages.before, after: afterLabel ?? messages.after }

  const cell = (side: 'before' | 'after', value: ReactNode, change: FieldDiffChange) => {
    // An empty string draws nothing, so it shows as missing too.
    const empty = missing(value) || value === ''
    const marked = !empty && (side === 'before' ? change === 'removed' || change === 'changed' : change === 'added' || change === 'changed')
    return <td className="sl-field-diff-cell" data-side={side} data-empty={empty ? '' : undefined}>
      <span className="sl-field-diff-side" aria-hidden="true">{sides[side]}</span>
      {empty
        ? <span className="sl-field-diff-empty"><span aria-hidden="true">—</span><VisuallyHidden>{messages.noValue}</VisuallyHidden></span>
        : <div className="sl-field-diff-value" data-marked={marked ? '' : undefined}>{typeof value === 'boolean' ? String(value) : value}</div>}
    </td>
  }

  return <div ref={ref} className={cx('sl-field-diff', className)} {...rest}>
    {toggle && <div className="sl-field-diff-bar">
      <label id={`${id}-toggle-label`} className="sl-field-diff-toggle" htmlFor={`${id}-toggle`}>{messages.diffHideUnchanged}</label>
      <FieldReset>
        <Switch size="sm" id={`${id}-toggle`} checked={hide} onCheckedChange={setHide} aria-labelledby={`${id}-toggle-label`} />
      </FieldReset>
    </div>}
    <table className="sl-field-diff-table" aria-label={ariaLabel} aria-labelledby={labelledBy} aria-describedby={describedBy}>
      {label && <VisuallyHidden as="caption">{label}</VisuallyHidden>}
      <thead className="sl-field-diff-head"><tr>
        <th className="sl-field-diff-header" scope="col">{messages.diffField}</th>
        <th className="sl-field-diff-header" scope="col">{sides.before}</th>
        <th className="sl-field-diff-header" scope="col">{sides.after}</th>
        <th className="sl-field-diff-header" scope="col">{messages.diffChange}</th>
      </tr></thead>
      <tbody>
        {shown.length === 0
          ? <tr className="sl-field-diff-row"><td className="sl-field-diff-none" colSpan={4}>{messages.diffNoChanges}</td></tr>
          : shown.map(({ field, change }) => <tr key={field.id} className="sl-field-diff-row" data-change={change}>
            <th className="sl-field-diff-field" scope="row">{field.label}</th>
            {cell('before', field.before, change)}
            {cell('after', field.after, change)}
            <td className="sl-field-diff-change"><Badge tone={tones[change]}>{word(change, messages)}</Badge></td>
          </tr>)}
      </tbody>
    </table>
    {hidden > 0 && <p className="sl-field-diff-hidden">{messages.diffHiddenFields(hidden)}</p>}
  </div>
})
