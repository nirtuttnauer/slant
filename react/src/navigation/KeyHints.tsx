import {
  Fragment, forwardRef, useEffect, useRef, useState, useSyncExternalStore, type HTMLAttributes, type RefObject,
} from 'react'
import { cx } from '../cx'
import {
  ariaKeyShortcuts, formatCombo, isApple, matchesCombo, parseCombo, useIsomorphicLayoutEffect, useMergedRefs, useRovingFocus, useSlant,
} from '../internal'
import { Kbd } from '../primitives/Kbd'
import { VisuallyHidden } from '../primitives/VisuallyHidden'

export type Shortcut = {
  /** A stable id, unique in the list. */
  id: string
  /**
   * The keys as text, read by parseCombo: modifiers, then the key, joined with "+" ("Mod+Shift+K", "Alt+ArrowUp", "?", "F2").
   * "Mod" is ⌘ on Apple platforms and Ctrl elsewhere. An array lists alternatives, written "↑ / ↓".
   */
  keys: string | readonly string[]
  /** What it does, in a few words: the hint's text and the sheet's row. */
  label: string
  /** A longer explanation, shown under the label in the ShortcutSheet only. */
  description?: string
  /** Where it works: the ShortcutSheet section it sits in. Shortcuts without one go under `messages.generalShortcuts`. */
  group?: string
  /**
   * Where KeyHints shows it: the primary tier, the secondary one (muted, and hidden while the bar is narrow),
   * or `false` to keep it to the ShortcutSheet.
   * @default 'primary'
   */
  hint?: 'primary' | 'secondary' | false
  /** Runs it. It makes the hint a button, and with KeyHints' `bindKeys` its keys run it too. */
  onPress?: () => void
  /** Shown muted; its hint button is disabled and its keys don't run it. */
  disabled?: boolean
}

export type KeyHintsProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The shortcuts, as data: the same list a ShortcutSheet takes. Hints show in the list's order, the primary tier first. */
  shortcuts: readonly Shortcut[]
  /**
   * The bar's accessible name. From the root's `messages.keyboardShortcuts`.
   * @default 'Keyboard shortcuts'
   */
  label?: string
  /**
   * Runs a shortcut's `onPress` when its keys are pressed: `true` listens on the whole document, a ref on that
   * element only. Keys typed into a field run only shortcuts with Mod, Ctrl, Alt
   * or Meta, and keys from inside an open modal dialog that doesn't hold the bar are left to it.
   */
  bindKeys?: boolean | RefObject<HTMLElement | null>
  /**
   * Height of each hint on the control scale: 28 or 34px at regular density.
   * @default 'sm'
   */
  size?: 'sm' | 'md'
}

type Tier = 'primary' | 'secondary'

const noSubscription = () => () => {}
const onApple = () => isApple()
const onServer = () => false

// Whether caps are drawn for an Apple keyboard: false on the server and while
// hydrating, so the markup matches, then the browser's own answer. Not
// exported from the package; ShortcutSheet shares it.
export function useAppleKeys() {
  return useSyncExternalStore(noSubscription, onApple, onServer)
}

export const alternatives = (keys: Shortcut['keys']): string[] => typeof keys === 'string' ? [keys] : [...keys]

// Development builds only: bundlers replace process.env.NODE_ENV, and where
// nothing does, `process` is missing and there is no warning.
function development() {
  try {
    return process.env.NODE_ENV !== 'production'
  } catch {
    return false
  }
}

// A combo that doesn't parse is drawn as its text, and reported once.
const reported = new Set<string>()
function readCombo(text: string) {
  const combo = parseCombo(text)
  if (!combo && !reported.has(text) && development()) {
    reported.add(text)
    console.warn(`Slant: "${text}" is not a key combo Slant can read, so it is shown as written. Write the modifiers, then the key, joined with "+": "Mod+Shift+K".`)
  }
  return combo
}

// The value for aria-keyshortcuts: every alternative that parses, space-separated.
const ariaShortcuts = (keys: Shortcut['keys'], apple: boolean) => alternatives(keys)
  .map(text => parseCombo(text))
  .flatMap(combo => combo ? [ariaKeyShortcuts(combo, apple)] : [])
  .join(' ') || undefined

// The caps for one shortcut, for KeyHints and ShortcutSheet: each alternative
// is an outer <kbd> of Kbd caps (nested kbd is how HTML writes a combo), in
// this platform's glyphs. The caps are hidden from screen readers, which read
// the keys' names instead ("Control+Shift+K"), not the glyphs. Not exported
// from the package.
export function KeyCombo({ keys }: { keys: Shortcut['keys'] }) {
  const apple = useAppleKeys()
  return <span className="sl-key-combos">
    {alternatives(keys).map((text, index) => {
      const combo = readCombo(text)
      const caps = combo ? formatCombo(combo, apple) : [text]
      return <Fragment key={text}>
        {index > 0 && <span className="sl-key-combo-or">/</span>}
        <kbd className="sl-key-combo">
          {caps.map(cap => <Kbd key={cap} aria-hidden="true">{cap}</Kbd>)}
          <VisuallyHidden>{combo ? ariaKeyShortcuts(combo, apple) : text}</VisuallyHidden>
        </kbd>
      </Fragment>
    })}
  </span>
}

// Where a typed key belongs to the field, not to a shortcut.
const typing = (element: Element) =>
  (element as HTMLElement).isContentEditable || element.matches('input, textarea, select')
// Enter and Space press a focused button or link: that's theirs too.
const activates = (element: Element, key: string) =>
  (key === 'Enter' || key === ' ') && element.matches('button, a[href], summary, [role="button"], [role="link"]')

// The open modal dialog the element sits in, if any.
const modalSelector = 'dialog[open], [aria-modal="true"]'
function modalAround(element: Element) {
  for (let node = element.closest(modalSelector); node; node = node.parentElement?.closest(modalSelector) ?? null) {
    if (!(node instanceof HTMLDialogElement)) return node
    try {
      if (node.matches(':modal')) return node
    } catch {
      return node
    }
  }
  return null
}

// A bar of the keys that work right now: each hint is its caps and a label,
// and a pressable one is a button in a toolbar (one tab stop, arrows between
// them). Primary hints come first, then the secondary tier, muted, which steps
// aside when the bar is narrow. With `bindKeys` the keys run the shortcuts
// too. The ref and other attributes go on the root.
export const KeyHints = forwardRef<HTMLDivElement, KeyHintsProps>(function KeyHints({
  shortcuts, label, bindKeys, size = 'sm', className, onKeyDown, ...rest
}, ref) {
  const { messages } = useSlant()
  const apple = useAppleKeys()
  const root = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRefs(ref, root)
  const secondaryTier = useRef<HTMLDivElement>(null)
  const roving = useRovingFocus({ orientation: 'horizontal' })
  // The last hint to have focus: the tab stop while it can take it.
  const [focused, setFocused] = useState<string>()
  // Whether the container query has hidden the secondary tier.
  const [concealed, setConcealed] = useState(false)

  const primary = shortcuts.filter(shortcut => (shortcut.hint ?? 'primary') === 'primary')
  const secondary = shortcuts.filter(shortcut => shortcut.hint === 'secondary')
  const pressable = primary.some(shortcut => shortcut.onPress) || secondary.some(shortcut => shortcut.onPress)
  const hasSecondary = secondary.length > 0

  // The stylesheet decides when the secondary tier hides (a container query,
  // right before hydration too); this reads its answer whenever the bar
  // resizes, so the arrows and the tab stop skip hints that aren't shown.
  useIsomorphicLayoutEffect(() => {
    const element = root.current
    const tier = secondaryTier.current
    if (!element || !tier) {
      setConcealed(false)
      return
    }
    const measure = () => setConcealed(getComputedStyle(tier).display === 'none')
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [hasSecondary])

  // The keys themselves: the first enabled shortcut with onPress whose combo
  // (any of its alternatives) the keydown makes runs, and its default is
  // prevented. Repeats and keys already handled are skipped. It listens on the
  // document even for a ref, so React's handlers inside the element (which run
  // from the root, after a listener on the element itself) have had their say,
  // and a key they took is seen as taken; a ref only limits where keys count.
  const latest = useRef(shortcuts)
  latest.current = shortcuts
  useEffect(() => {
    if (!bindKeys) return
    const target = root.current?.ownerDocument ?? document
    const listener = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing) return
      const from = event.target instanceof Element ? event.target : null
      if (bindKeys !== true && !(from && bindKeys.current?.contains(from))) return
      // On the document, a modal dialog's keys are its own, unless the bar is
      // inside it; and a bar inside a closed dialog isn't listening.
      if (bindKeys === true) {
        const host = root.current?.closest('dialog')
        if (host && !host.open) return
        const modal = from && modalAround(from)
        if (modal && !(root.current && modal.contains(root.current))) return
      }
      for (const shortcut of latest.current) {
        if (!shortcut.onPress || shortcut.disabled) continue
        const combo = alternatives(shortcut.keys).map(text => parseCombo(text)).find(each => each && matchesCombo(event, each))
        if (!combo) continue
        const modified = combo.mod || combo.ctrl || combo.alt || combo.meta
        if (!modified && from && (typing(from) || activates(from, event.key))) return
        event.preventDefault()
        shortcut.onPress()
        return
      }
    }
    target.addEventListener('keydown', listener as EventListener)
    return () => target.removeEventListener('keydown', listener as EventListener)
  }, [bindKeys])

  const reachable = (shortcut: Shortcut, tier: Tier) => Boolean(shortcut.onPress) && !shortcut.disabled && !(concealed && tier === 'secondary')
  const stops = [...primary.filter(shortcut => reachable(shortcut, 'primary')), ...secondary.filter(shortcut => reachable(shortcut, 'secondary'))]
  const stop = (stops.find(shortcut => shortcut.id === focused) ?? stops[0])?.id

  const hint = (shortcut: Shortcut, tier: Tier) => {
    const content = <>
      <KeyCombo keys={shortcut.keys} />
      <span className="sl-key-hint-label">{shortcut.label}</span>
    </>
    if (!shortcut.onPress) {
      return <span key={shortcut.id} className="sl-key-hint" data-tier={tier} data-disabled={shortcut.disabled ? '' : undefined}>{content}</span>
    }
    const hidden = concealed && tier === 'secondary'
    return <button key={shortcut.id} type="button" className="sl-key-hint" data-tier={tier}
      disabled={shortcut.disabled} tabIndex={shortcut.id === stop ? 0 : -1} data-roving-item={hidden ? undefined : ''}
      aria-keyshortcuts={ariaShortcuts(shortcut.keys, apple)}
      onFocus={() => setFocused(shortcut.id)} onClick={() => shortcut.onPress?.()}>
      {content}
    </button>
  }

  // The role is toolbar or group, which both take a name and the toolbar's
  // arrow keys; the linter can't read a role from an expression.
  // biome-ignore lint/a11y/noStaticElementInteractions: a toolbar or a group, by `pressable`
  // biome-ignore lint/a11y/useAriaPropsSupportedByRole: a toolbar or a group, by `pressable`
  return <div role={pressable ? 'toolbar' : 'group'} aria-label={label ?? messages.keyboardShortcuts} data-size={size}
    {...rest} ref={rootRef} className={cx('sl-key-hints', className)}
    onKeyDown={event => {
      onKeyDown?.(event)
      if ((event.target as Element).closest('.sl-key-hint')) roving.onKeyDown(event)
    }}>
    {primary.length > 0 && <div className="sl-key-hints-tier" data-tier="primary">{primary.map(shortcut => hint(shortcut, 'primary'))}</div>}
    {hasSecondary && <div ref={secondaryTier} className="sl-key-hints-tier" data-tier="secondary">
      {secondary.map(shortcut => hint(shortcut, 'secondary'))}
    </div>}
  </div>
})
