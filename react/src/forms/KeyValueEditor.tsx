import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { Switch } from '../controls/Switch'
import { cx } from '../cx'
import { useControllableState, useField, useSlant } from '../internal'
import { Input } from '../primitives/Input'
import { Repeater, RepeaterSlotsContext, type RepeaterRow } from './Repeater'
import { Select } from './Select'
import { Textarea } from './Textarea'

export type KeyValueType = 'text' | 'number' | 'boolean' | 'json'

export type KeyValuePair = {
  /** The key as typed. Spaces around it don't count, in the duplicate check or the submitted object. */
  key: string
  /** The value as typed, whatever its type: `"8080"`, `"true"`, `'{"a":1}'`. */
  value: string
  /** The value's type, one of the editor's `types`. Without one (or with one the editor doesn't offer), the first of them. */
  type?: KeyValueType
}

export type KeyValueEditorProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue' | 'onChange'> & {
  /** The pairs, one row each. Pass it with onValueChange to control the editor; leave it out to let it keep its own. */
  value?: KeyValuePair[]
  /**
   * The pairs an uncontrolled editor starts with.
   * @default []
   */
  defaultValue?: KeyValuePair[]
  /** Called with the new pairs after every edit, add, remove and move, errors and all. */
  onValueChange?: (value: KeyValuePair[]) => void
  /**
   * The value types a row can take. With more than one, each row gets a type Select, and a pair without a type takes the first.
   * Changing a row's type converts its value where it can (to boolean, "true" stays and anything else is "false"; to number or
   * JSON, a value that parses stays) and clears it otherwise.
   * @default ['text']
   */
  types?: readonly KeyValueType[]
  /**
   * The key column's name: its head, and the start of each key's accessible name ("Key 2"). From the root's `messages.key`.
   * @default 'Key'
   */
  keyLabel?: string
  /**
   * The value column's name: its head, and the start of each value's accessible name ("Value 2"). From the root's `messages.value`.
   * @default 'Value'
   */
  valueLabel?: string
  /** Placeholder text in every empty key. */
  keyPlaceholder?: string
  /** Placeholder text in every empty text, number or JSON value. */
  valuePlaceholder?: string
  /** Whether `PATH` and `path` are different keys, in the duplicate check and the submitted object. */
  caseSensitive?: boolean
  /**
   * An extra rule for keys, such as an environment variable's pattern: return the error to show, or nothing when the key is fine.
   * It gets non-empty keys only, without the spaces around them, and its error shows once the key has lost focus.
   */
  validateKey?: (key: string) => string | null | undefined
  /** The fewest rows: at this count Remove is unavailable, and says why. */
  min?: number
  /** The most rows: at this count Add is unavailable, and says why. */
  max?: number
  /**
   * The Add button's text. From the root's `messages.addItem`.
   * @default 'Add'
   */
  addLabel?: ReactNode
  /** The group's accessible name, unless a Field's label or `aria-labelledby` names it. */
  label?: string
  /**
   * Submits the pairs with a form: a hidden input with this name carries them as a JSON object (`{"PORT":8080}`): non-empty keys,
   * values parsed by type (one that doesn't parse goes as its text), the last of duplicate keys winning. With no pairs, `{}`.
   */
  name?: string
  /** The id of the form the hidden input belongs to, when the editor sits outside it. */
  form?: string
  /** Disables every cell and button. A disabled editor is not submitted. Inside a Field, the field's `disabled` does this. */
  disabled?: boolean
  /**
   * Keeps the cells focusable and readable, but nothing changes them, and leaves out Add, the move and remove buttons and the grip.
   * Inside a Field, the field's `readOnly` does this.
   */
  readOnly?: boolean
  /** Marks the group invalid (`data-invalid`, a danger border round the rows). Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
  /** The cells' and buttons' height: 28 or 34px at regular density. */
  size?: 'sm' | 'md'
}

const textOnly: readonly KeyValueType[] = ['text']

const numeric = (text: string) => text.trim() !== '' && Number.isFinite(Number(text))
function parsesJson(text: string) {
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

// A value carried over to another type: kept where it means the same, else cleared.
function convert(value: string, to: KeyValueType) {
  if (to === 'boolean') return value.trim() === 'true' ? 'true' : 'false'
  if (to === 'number') return numeric(value) ? value.trim() : ''
  if (to === 'json') return value.trim() === '' || parsesJson(value) ? value : ''
  return value
}

// The value as the submitted object holds it; one that doesn't parse goes as its text.
function parsed(value: string, type: KeyValueType): unknown {
  if (type === 'number') return numeric(value) ? Number(value) : value
  if (type === 'boolean') return value.trim() === 'true'
  if (type === 'json') {
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }
  return value
}

// No value typed (a boolean has none until it is switched on).
const valueless = (value: string, type: KeyValueType) => type === 'boolean' ? value.trim() !== 'true' : value.trim() === ''

// Keys and values in rows, built on Repeater: column heads over the rows,
// each row a key, an optional type and a value, with the row's grip and
// buttons. A key used twice marks both rows at once; an empty key beside a
// value, a value that doesn't parse and a key `validateKey` refuses show
// their errors under the cell once it has lost focus. The ref, className,
// style and other attributes reach Repeater's root, the role="group".
export const KeyValueEditor = forwardRef<HTMLDivElement, KeyValueEditorProps>(function KeyValueEditor({
  value: valueProp, defaultValue = [], onValueChange, types = textOnly, keyLabel, valueLabel, keyPlaceholder, valuePlaceholder,
  caseSensitive = true, validateKey, min, max, addLabel, label, name, form, disabled, readOnly, invalid, size = 'md', className, ...rest
}, ref) {
  const { messages } = useSlant()
  const [pairs, setPairs] = useControllableState<KeyValuePair[]>({ value: valueProp, defaultValue, onChange: onValueChange })
  // Repeater wires the Field to the group; the cells inside its rows are
  // kept from the field, so they take its disabled and read-only states here.
  const field = useField()
  const off = disabled ?? field?.disabled ?? false
  const fixed = readOnly ?? field?.readOnly ?? false
  // The cells that have lost focus, as "<row id>:key" and "<row id>:value";
  // Repeater's row ids follow a row as it moves.
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set())
  const touch = (cell: string) => setTouched(previous => previous.has(cell) ? previous : new Set(previous).add(cell))

  const kinds = types.length ? types : textOnly
  const typed = kinds.length > 1
  const typeOf = (pair: KeyValuePair) => pair.type && kinds.includes(pair.type) ? pair.type : kinds[0]
  const keyName = keyLabel ?? messages.key
  const valueName = valueLabel ?? messages.value
  const normal = (key: string) => caseSensitive ? key.trim() : key.trim().toLowerCase()

  // How many rows use each key, for the live duplicate check.
  const uses = new Map<string, number>()
  for (const pair of pairs) {
    const key = normal(pair.key)
    if (key) uses.set(key, (uses.get(key) ?? 0) + 1)
  }
  const keyError = (pair: KeyValuePair, id: string) => {
    const key = normal(pair.key)
    if (!key) {
      const left = touched.has(`${id}:key`) || touched.has(`${id}:value`)
      return left && !valueless(pair.value, typeOf(pair)) ? messages.keyRequired : null
    }
    if ((uses.get(key) ?? 0) > 1) return messages.duplicateKey(pair.key.trim())
    return touched.has(`${id}:key`) ? validateKey?.(pair.key.trim()) || null : null
  }
  const valueError = (pair: KeyValuePair, id: string) => {
    const type = typeOf(pair)
    if (!touched.has(`${id}:value`) || pair.value.trim() === '') return null
    if (type === 'number' && !numeric(pair.value)) return messages.invalidNumber
    if (type === 'json' && !parsesJson(pair.value)) return messages.invalidJson
    return null
  }

  // The submitted object: non-empty keys, values parsed by type, the last of
  // duplicate keys winning (in the place the first one had).
  const submitted = () => {
    const entries = new Map<string, [string, unknown]>()
    for (const pair of pairs) {
      const key = pair.key.trim()
      if (key) entries.set(normal(key), [key, parsed(pair.value, typeOf(pair))])
    }
    return JSON.stringify(Object.fromEntries(entries.values()))
  }

  const newPair = (): KeyValuePair => typed
    ? { key: '', value: kinds[0] === 'boolean' ? 'false' : '', type: kinds[0] }
    : { key: '', value: kinds[0] === 'boolean' ? 'false' : '' }
  const typeOptions = kinds.map(type => ({ value: type, label: messages.valueTypeName(type) }))

  const cells = (pair: KeyValuePair, row: RepeaterRow<KeyValuePair>) => {
    const position = row.index + 1
    const type = typeOf(pair)
    const keyProblem = keyError(pair, row.id)
    const valueProblem = valueError(pair, row.id)
    const keyErrorId = `${row.id}-key-error`
    const valueErrorId = `${row.id}-value-error`
    const valueCell = messages.keyValueCell(valueName, position)
    const setValue = (next: string) => row.update(current => ({ ...current, value: next }))
    const common = {
      'aria-label': valueCell, disabled: off, readOnly: fixed, invalid: Boolean(valueProblem) || undefined,
      'aria-describedby': valueProblem ? valueErrorId : undefined, onBlur: () => touch(`${row.id}:value`),
    }
    return <div className="sl-key-value-row">
      <div className="sl-key-value-cell" data-column="key">
        <Input className="sl-key-value-key" mono size={size} aria-label={messages.keyValueCell(keyName, position)}
          value={pair.key} placeholder={keyPlaceholder} autoComplete="off" spellCheck={false}
          disabled={off} readOnly={fixed} invalid={Boolean(keyProblem) || undefined} aria-describedby={keyProblem ? keyErrorId : undefined}
          onChange={event => { const next = event.target.value; row.update(current => ({ ...current, key: next })) }}
          onBlur={() => touch(`${row.id}:key`)} />
        {keyProblem && <p id={keyErrorId} className="sl-key-value-error"><span className="sl-key-value-error-mark" aria-hidden="true" />{keyProblem}</p>}
      </div>
      {typed && <div className="sl-key-value-cell" data-column="type">
        <Select className="sl-key-value-type" size={size} options={typeOptions} value={type} label={messages.keyValueCell(messages.valueType, position)}
          disabled={off} readOnly={fixed}
          onValueChange={next => {
            const to = next as KeyValueType
            row.update(current => ({ ...current, type: to, value: convert(current.value, to) }))
          }} />
      </div>}
      <div className="sl-key-value-cell" data-column="value" data-type={type}>
        {type === 'boolean'
          ? <Switch className="sl-key-value-switch" size={size} aria-label={valueCell} checked={pair.value.trim() === 'true'}
            disabled={off} aria-readonly={fixed || undefined}
            onCheckedChange={on => { if (!fixed) setValue(on ? 'true' : 'false') }} />
          : type === 'json'
            ? <Textarea className="sl-key-value-json" mono autosize rows={1} maxRows={8} spellCheck={false} {...common}
              value={pair.value} placeholder={valuePlaceholder} onChange={event => setValue(event.target.value)} />
            : <Input className="sl-key-value-value" size={size} inputMode={type === 'number' ? 'decimal' : undefined}
              autoComplete="off" {...common}
              value={pair.value} placeholder={valuePlaceholder} onChange={event => setValue(event.target.value)} />}
        {valueProblem && <p id={valueErrorId} className="sl-key-value-error"><span className="sl-key-value-error-mark" aria-hidden="true" />{valueProblem}</p>}
      </div>
    </div>
  }

  // Column heads over the rows, hidden from assistive technology (each cell
  // is named for its column already), lined up with the cells: room for the
  // grip, the columns, and room for the row's three buttons.
  const head = <div className="sl-key-value-head" aria-hidden="true">
    {!fixed && <span className="sl-key-value-head-grip" />}
    <div className="sl-key-value-head-columns">
      <span className="sl-key-value-head-cell">{keyName}</span>
      {typed && <span className="sl-key-value-head-cell">{messages.valueType}</span>}
      <span className="sl-key-value-head-cell">{valueName}</span>
    </div>
    {!fixed && <span className="sl-key-value-head-actions">
      <span className="sl-key-value-head-action" />
      <span className="sl-key-value-head-action" />
      <span className="sl-key-value-head-action" />
    </span>}
  </div>
  const hidden = name !== undefined ? <input type="hidden" name={name} form={form} value={submitted()} disabled={off} /> : undefined

  return <RepeaterSlotsContext.Provider value={{ head, after: hidden }}>
    <Repeater {...rest} ref={ref} className={cx('sl-key-value-editor', className)} data-typed={typed ? '' : undefined}
      value={pairs} onValueChange={setPairs} newItem={newPair}
      itemLabel={(pair, index) => pair.key.trim() || messages.itemName(index + 1)}
      min={min} max={max} addLabel={addLabel} label={label} disabled={disabled} readOnly={readOnly} invalid={invalid} size={size}>
      {cells}
    </Repeater>
  </RepeaterSlotsContext.Provider>
})
