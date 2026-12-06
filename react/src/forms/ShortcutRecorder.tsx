import { forwardRef, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { XIcon } from '../icons'
import {
  ariaKeyShortcuts, comboFromEvent, formatCombo, formatComboText, isApple, isReservedCombo, parseCombo, safeId, sameCombo,
  useAnnouncer, useControllableState, useField, useFieldControl, useIsomorphicLayoutEffect, useMergedRefs, useSlant, type KeyCombo,
} from '../internal'
import { Button } from '../primitives/Button'
import { Kbd } from '../primitives/Kbd'
import { VisuallyHidden } from '../primitives/VisuallyHidden'

// A shortcut taken by another action: its text as parseCombo reads it
// ("Mod+S"), alone or with the action's name for the refusal.
export type ShortcutConflict = string | { keys: string; label: string }

export type ShortcutRecorderProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'defaultValue' | 'onChange' | 'type' | 'name' | 'form' | 'disabled' | 'placeholder'> & {
  /**
   * The shortcut as canonical text ("Mod+Shift+K", Mod being ⌘ on Apple platforms and Ctrl elsewhere), or null for none.
   * Pass it with onValueChange to control the recorder; leave it out to let it keep its own.
   */
  value?: string | null
  /**
   * The shortcut an uncontrolled recorder starts with.
   * @default null
   */
  defaultValue?: string | null
  /** Called with the canonical text of a newly recorded shortcut, or null when it is cleared. */
  onValueChange?: (value: string | null) => void
  /** Whether it is listening for a shortcut. Pass it with onRecordingChange to control it; leave it out to let the recorder keep its own. */
  recording?: boolean
  /** Whether an uncontrolled recorder starts listening (it takes focus to do so). */
  defaultRecording?: boolean
  /** Called with the new state whenever recording starts or stops. */
  onRecordingChange?: (recording: boolean) => void
  /**
   * Shortcuts other actions already use, refused with the action's name when given (`{ keys: 'Mod+S', label: 'Save' }`).
   * The recorder's own value is never a conflict, so the whole list of an app's shortcuts can be passed.
   */
  conflicts?: readonly ShortcutConflict[]
  /**
   * Accepts the combinations the browser or the system keeps for itself (Mod+W, Mod+T, Mod+Q and the like), which a page can't reliably take.
   * @default false
   */
  allowReserved?: boolean
  /**
   * Refuses a printable key (a letter, digit, symbol or Space, with or without Shift) unless Mod, Ctrl, Alt or Meta is held,
   * since it would fire while the reader types. Function keys and named keys such as F5 or ArrowUp may go alone.
   * @default true
   */
  requireModifier?: boolean
  /** Your own rule, run after the built-in ones: return a reason to refuse the combination, or nothing to accept it. `text` is its canonical text. */
  validate?: (combo: KeyCombo, text: string) => string | null | undefined
  /**
   * Shows a × button that clears the shortcut while there is one.
   * @default true
   */
  clearable?: boolean
  /**
   * What the recorder shows while there is no shortcut. From the root's `messages.noShortcut`.
   * @default 'None'
   */
  placeholder?: ReactNode
  /** The accessible name, unless a Field's label or `aria-labelledby` names the recorder. The shortcut is read after it. */
  label?: string
  /** Submits the shortcut with a form: a hidden input with this name carries its canonical text (`''` while there is none). */
  name?: string
  /** The id of the form the hidden input belongs to, when the recorder sits outside it. */
  form?: string
  /**
   * Height on the control scale: 28, 34 or 40px at regular density.
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
  /** Sets aria-invalid and a danger border. Inside a Field, the field's `invalid` does this. */
  invalid?: boolean
  /** Focusable and showing its shortcut, but never records and has no clear button. Inside a Field, the field's `readOnly` does this. */
  readOnly?: boolean
  /** Dims the recorder and ignores input; a disabled recorder is not submitted. Inside a Field, the field's `disabled` does this. */
  disabled?: boolean
}

// The spoken form of a shortcut, one word per cap with spaces between them. A cap
// that is a word is said as drawn ("Ctrl Shift K" off Apple platforms), so the
// button's name contains its visible text (WCAG 2.5.3, label in name); a symbol
// cap is said by its aria-keyshortcuts name ("Shift Meta K" for ⇧ ⌘ K).
function spoken(combo: KeyCombo, apple: boolean) {
  const text = ariaKeyShortcuts(combo, apple)
  const modifiers = text.slice(0, text.length - combo.key.length).split('+').filter(Boolean)
  const caps = formatCombo(combo, apple)
  return [...modifiers, combo.key].map((word, index) => (/[\p{L}\p{N}]/u.test(caps[index] ?? '') ? caps[index] : word)).join(' ')
}

// The modifiers a keydown or keyup holds, as caps, without its key.
function heldCaps(event: KeyboardEvent, apple: boolean) {
  const { ctrlKey, altKey, shiftKey, metaKey } = event
  const held = comboFromEvent({ key: 'A', ctrlKey, altKey, shiftKey, metaKey }, apple)
  return held ? formatCombo(held, apple).slice(0, -1) : []
}

// A key that types a character, which a page shortcut would steal while the reader types.
const printable = (combo: KeyCombo) => combo.key.length === 1 || combo.key === 'Space'
const modified = (combo: KeyCombo) => combo.mod || combo.ctrl || combo.alt || combo.meta

// A field that records a key combination. Press it (Enter, Space or a click)
// and it listens: the modifiers held so far show as key caps, and the first
// full combination is checked (reserved, missing a modifier, taken, your own
// rule) and either kept or refused with the reason under the field. Escape
// cancels, Backspace clears, and Tab moves on. The value is platform-neutral
// text ("Mod+K"), drawn as ⌘ K on a Mac and Ctrl K elsewhere. The ref and
// other attributes reach the record button; className and style the field.
export const ShortcutRecorder = forwardRef<HTMLButtonElement, ShortcutRecorderProps>(function ShortcutRecorder({
  value: valueProp, defaultValue = null, onValueChange, recording: recordingProp, defaultRecording = false, onRecordingChange,
  conflicts, allowReserved = false, requireModifier = true, validate, clearable = true, placeholder, label, name, form,
  size = 'md', invalid, readOnly, disabled, className, style, onKeyDown, onKeyUp, onPointerDown, onClick, onBlur,
  'aria-label': ariaLabel, ...rest
}, ref) {
  const { messages } = useSlant()
  const announce = useAnnouncer()
  const [value, setValue] = useControllableState<string | null>({ value: valueProp, defaultValue, onChange: onValueChange })
  const [recordingState, setRecording] = useControllableState({ value: recordingProp, defaultValue: defaultRecording, onChange: onRecordingChange })

  // Inside a Field: its id, description, error and states. The label names
  // the button with its value through aria-labelledby, so aria-label (which
  // would override both) becomes a hidden name instead.
  const field = useFieldControl({ ...rest, invalid, disabled, readOnly })
  const fieldLabel = useField()
  const recording = recordingState && !field.disabled && !field.readOnly

  // Read once mounted, so a server render (which can't know) and the first
  // client render agree; the layout effect swaps the caps before paint.
  const [apple, setApple] = useState(false)
  useIsomorphicLayoutEffect(() => setApple(isApple()), [])

  const [held, setHeld] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  // A recording starts and ends with nothing held and no refusal showing.
  const [wasRecording, setWasRecording] = useState(recording)
  if (wasRecording !== recording) {
    setWasRecording(recording)
    setHeld([])
    setError(null)
  }

  const ids = safeId(useId(), 'shortcut-recorder')
  const button = useRef<HTMLButtonElement>(null)
  const merged = useMergedRefs(ref, button)
  // Whether the click on its way began as a press on the button itself: one
  // that comes from the Field's label only focuses it, as a Select's does.
  const pressed = useRef(false)

  // Recording listens to the keys, which only reach a focused button.
  useEffect(() => {
    const element = button.current
    if (recording && element && element.ownerDocument.activeElement !== element) element.focus()
  }, [recording])

  const combo = value ? parseCombo(value) : null
  const caps = combo ? formatCombo(combo, apple) : []
  const capsText = (keys: KeyCombo) => formatCombo(keys, apple).join(' ')

  const stop = () => setRecording(false)
  const refuse = (reason: string) => {
    setError(reason)
    announce(reason)
  }
  // The checks, in order; the first that fails is the reason.
  const record = (keys: KeyCombo) => {
    const text = formatComboText(keys)
    if (!allowReserved && isReservedCombo(keys, apple)) return refuse(messages.shortcutReserved(capsText(keys)))
    if (requireModifier && printable(keys) && !modified(keys)) return refuse(messages.shortcutNeedsModifier(capsText(keys)))
    if (!(combo && sameCombo(keys, combo, apple))) {
      for (const conflict of conflicts ?? []) {
        const { keys: taken, label: usedBy } = typeof conflict === 'string' ? { keys: conflict, label: undefined } : conflict
        const other = parseCombo(taken)
        if (other && sameCombo(keys, other, apple)) return refuse(messages.shortcutConflict(capsText(keys), usedBy))
      }
    }
    const reason = validate?.(keys, text)
    if (reason) return refuse(reason)
    setValue(text)
    stop()
    announce(messages.shortcutSet(capsText(keys)))
  }

  const clear = () => {
    setValue(null)
    announce(messages.shortcutCleared)
    button.current?.focus()
  }

  const keys = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.nativeEvent.isComposing || field.disabled) return
    const { key, ctrlKey, altKey, metaKey, shiftKey } = event
    if (!recording) {
      if (field.readOnly || (key !== 'Enter' && key !== ' ') || ctrlKey || altKey || metaKey) return
      // The click a key would send is dropped (see onClick), so this alone starts it.
      event.preventDefault()
      setRecording(true)
      return
    }
    // Tab and Shift+Tab end the recording and move focus as ever.
    if (key === 'Tab' && !ctrlKey && !altKey && !metaKey) {
      stop()
      return
    }
    // Every other key is the recorder's: it never scrolls the page, types,
    // or closes a Dialog around it.
    event.preventDefault()
    event.stopPropagation()
    const pressedCombo = comboFromEvent(event, apple)
    if (!pressedCombo) {
      setHeld(heldCaps(event, apple))
      return
    }
    if (event.repeat) return
    const bare = !ctrlKey && !altKey && !metaKey && !shiftKey
    if (bare && key === 'Escape') {
      stop()
      return
    }
    if (bare && (key === 'Backspace' || key === 'Delete')) {
      setValue(null)
      stop()
      announce(messages.shortcutCleared)
      return
    }
    record(pressedCombo)
  }

  // An own `label` (or aria-label) names the button through a hidden span,
  // so the value can follow it in aria-labelledby.
  const named = rest['aria-labelledby'] ?? (fieldLabel?.hasLabel ? fieldLabel.labelId : undefined)
  const ownName = named ? undefined : label ?? ariaLabel
  const labelledBy = [named ?? (ownName ? `${ids}-name` : undefined), `${ids}-value`].filter(Boolean).join(' ')
  const describedBy = [field.describedBy, recording && `${ids}-hint`, error && `${ids}-error`].filter(Boolean).join(' ') || undefined
  const fieldInvalid = field.invalid || Boolean(error)
  const showClear = clearable && Boolean(value) && !field.readOnly && !field.disabled

  return <>
    <div className={cx('sl-shortcut-recorder', className)} style={style} data-size={size}
      data-recording={recording ? '' : undefined} data-invalid={fieldInvalid ? '' : undefined}
      data-readonly={field.readOnly ? '' : undefined} data-disabled={field.disabled ? '' : undefined}>
      <button type="button" {...rest} ref={merged} id={field.id} className="sl-shortcut-recorder-button"
        aria-labelledby={labelledBy} aria-describedby={describedBy} aria-invalid={fieldInvalid || undefined}
        data-recording={recording ? '' : undefined} data-readonly={field.readOnly ? '' : undefined} disabled={field.disabled}
        onKeyDown={keys}
        onKeyUp={event => {
          onKeyUp?.(event)
          if (recording) setHeld(heldCaps(event, apple))
        }}
        onPointerDown={event => {
          onPointerDown?.(event)
          if (event.button !== 0) return
          pressed.current = true
          // A press that ends off the button never clicks it: forget it once its click would have come.
          document.addEventListener('pointerup', () => window.setTimeout(() => { pressed.current = false }), { once: true, capture: true })
        }}
        onClick={event => {
          onClick?.(event)
          const fromPress = pressed.current
          pressed.current = false
          if (event.defaultPrevented || field.disabled) return
          button.current?.focus()
          // A press starts a recording, and a second one cancels it.
          if (fromPress && !field.readOnly) setRecording(!recording)
        }}
        onBlur={event => {
          onBlur?.(event)
          if (recording) stop()
        }}>
        {recording && <span className="sl-shortcut-recorder-mark" aria-hidden="true" />}
        <span className="sl-shortcut-recorder-value" id={`${ids}-value`} data-placeholder={!recording && !combo ? '' : undefined}>
          {/* Recording, the name reads the prompt it shows (the held caps are only a preview). */}
          {recording
            ? <>
              {/* Off Apple platforms the held caps are words (Ctrl, Shift), so the name reads them as
                  drawn (label in name); Apple's symbols stay hidden and the prompt alone names it. */}
              {held.length > 0 && <span className="sl-shortcut-recorder-keys" aria-hidden={apple || undefined}>
                {held.flatMap((cap, index) => [index > 0 && ' ', <Kbd key={cap} className="sl-shortcut-recorder-key">{cap}</Kbd>])}
              </span>}
              <span className="sl-shortcut-recorder-prompt">{messages.pressShortcut}</span>
            </>
            : combo
              ? <>
                {/* Spaces between the caps keep them separate words for axe's label-in-name check;
                    the flex gap, not the spaces, draws the spacing. */}
                <span className="sl-shortcut-recorder-keys" aria-hidden="true">
                  {caps.flatMap((cap, index) => [index > 0 && ' ', <Kbd key={index} className="sl-shortcut-recorder-key">{cap}</Kbd>])}
                </span>
                <VisuallyHidden>{spoken(combo, apple)}</VisuallyHidden>
              </>
              : placeholder ?? messages.noShortcut}
        </span>
      </button>
      {showClear && <Button variant="ghost" size="sm" icon className="sl-shortcut-recorder-clear" aria-label={messages.clearShortcut} onClick={clear}>
        <XIcon size={14} />
      </Button>}
      {ownName !== undefined && <span id={`${ids}-name`} hidden>{ownName}</span>}
      {/* Says it is listening, politely, while it is: in the button's description. */}
      <VisuallyHidden id={`${ids}-hint`} className="sl-shortcut-recorder-hint" aria-live="polite">{recording ? messages.pressShortcut : ''}</VisuallyHidden>
      {name !== undefined && <input type="hidden" name={name} form={form} value={value ?? ''} disabled={field.disabled} />}
    </div>
    {error && <p className="sl-shortcut-recorder-error" id={`${ids}-error`}>
      <span className="sl-shortcut-recorder-error-mark" aria-hidden="true" />
      {error}
    </p>}
  </>
})
