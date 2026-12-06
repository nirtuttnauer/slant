// Keyboard shortcuts as data: parsed from text such as "Mod+Shift+K", read
// from a keydown, written as key caps, and compared. "Mod" is ⌘ on Apple
// platforms and Ctrl elsewhere, so one shortcut list serves both. Plain
// functions with no imports, so shared/slant-internals.test.mjs can run them.

export type KeyCombo = {
  /** The key itself: an uppercase letter or digit, a symbol, or a named key ("ArrowUp", "Enter", "Space", "F5"). */
  key: string
  /** ⌘ on Apple platforms, Ctrl elsewhere. */
  mod: boolean
  /** Ctrl as well as Mod: Control on a Mac. Never set together with mod on other platforms. */
  ctrl: boolean
  alt: boolean
  shift: boolean
  /** ⌘ or the Windows key as well as Mod: the Windows key on other platforms. Never set together with mod on a Mac. */
  meta: boolean
}

// `code` is optional: given (a DOM keydown has it), a letter or digit key
// that a modifier made type something else still reads as itself.
type KeyEventLike = { key: string; code?: string; ctrlKey: boolean; altKey: boolean; shiftKey: boolean; metaKey: boolean }

const modifierKeys = new Set(['Control', 'Alt', 'Shift', 'Meta', 'OS', 'AltGraph', 'CapsLock', 'Fn', 'FnLock', 'Hyper', 'Super'])

// Spellings people write, mapped to the key names keydown reports.
const aliases: Record<string, string> = {
  esc: 'Escape', escape: 'Escape', enter: 'Enter', return: 'Enter', space: 'Space', spacebar: 'Space', tab: 'Tab',
  backspace: 'Backspace', delete: 'Delete', del: 'Delete', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight',
  arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', home: 'Home', end: 'End',
  pageup: 'PageUp', pagedown: 'PageDown', insert: 'Insert', plus: '+', minus: '-',
}

// Whether the platform's primary modifier is ⌘. Pass `platform` to decide it
// yourself (tests, a server render); otherwise read from the browser.
export function isApple(platform?: string) {
  const source = platform ?? (typeof navigator === 'undefined' ? ''
    : (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || navigator.userAgent)
  return /Mac|iPhone|iPad|iPod/i.test(source)
}

// One key, normalised: letters uppercase, " " as Space, aliases resolved.
export function normalizeKey(key: string) {
  if (key === ' ') return 'Space'
  if (key.length === 1) return key.toUpperCase()
  return aliases[key.toLowerCase()] ?? key
}

// "Mod+Shift+K", "Ctrl+]", "Alt+ArrowUp", "Shift++": modifiers, then the key,
// joined with "+". Case doesn't matter for modifiers or named keys. Returns
// null when there's no key or a part isn't a modifier.
export function parseCombo(text: string): KeyCombo | null {
  const trimmed = text.trim()
  if (!trimmed) return null
  // A trailing "+" is the plus key itself ("Shift++", or "+" alone).
  const parts = trimmed === '+' ? ['+'] : trimmed.endsWith('++') ? [...trimmed.slice(0, -2).split('+'), '+'] : trimmed.split('+')
  const combo: KeyCombo = { key: '', mod: false, ctrl: false, alt: false, shift: false, meta: false }
  for (const [index, raw] of parts.entries()) {
    const part = raw.trim()
    const lower = part.toLowerCase()
    if (index < parts.length - 1) {
      if (lower === 'mod' || lower === 'cmdorctrl') combo.mod = true
      else if (lower === 'ctrl' || lower === 'control' || lower === '⌃') combo.ctrl = true
      else if (lower === 'alt' || lower === 'option' || lower === 'opt' || lower === '⌥') combo.alt = true
      else if (lower === 'shift' || lower === '⇧') combo.shift = true
      else if (lower === 'meta' || lower === 'cmd' || lower === 'command' || lower === 'win' || lower === 'super' || lower === '⌘') combo.meta = true
      else return null
    } else {
      if (!part) return null
      combo.key = normalizeKey(part)
    }
  }
  return combo.key ? combo : null
}

// The letter or digit on a key, from its position, when a modifier made it
// type another character: ⌥K types "˚" on a Mac and ⌥E starts an accent, and
// a Hebrew or Russian layout types its own letters under Ctrl. A key that
// still types a plain ASCII character keeps it, so other Latin layouts are
// read as printed. AltGr (Ctrl+Alt outside Apple platforms) is for typing
// characters, so it keeps them.
function letterOnKey(event: KeyEventLike, apple: boolean) {
  const { key, code } = event
  if (!code || !(event.altKey || event.ctrlKey || event.metaKey) || (!apple && event.ctrlKey && event.altKey)) return null
  if (key !== 'Dead' && !(key.length === 1 && /[^\x20-\x7e]/.test(key))) return null
  const match = /^(?:Key([A-Z])|Digit([0-9]))$/.exec(code)
  return match ? match[1] ?? match[2] : null
}

// The shortcut a keydown makes on this platform, or null for a press of a
// modifier alone. On a Mac ⌘ becomes Mod; elsewhere Ctrl does.
export function comboFromEvent(event: KeyEventLike, apple = isApple()): KeyCombo | null {
  const letter = letterOnKey(event, apple)
  if (!letter && (modifierKeys.has(event.key) || event.key === 'Dead' || event.key === 'Unidentified')) return null
  return {
    key: letter ?? normalizeKey(event.key),
    mod: apple ? event.metaKey : event.ctrlKey,
    ctrl: apple ? event.ctrlKey : false,
    alt: event.altKey,
    shift: event.shiftKey,
    meta: apple ? false : event.metaKey,
  }
}

// Resolves Mod for one platform, so two spellings of the same shortcut compare equal.
function physical(combo: KeyCombo, apple: boolean) {
  return {
    key: combo.key,
    ctrl: combo.ctrl || (!apple && combo.mod),
    meta: combo.meta || (apple && combo.mod),
    alt: combo.alt,
    shift: combo.shift,
  }
}

// Whether two shortcuts press the same keys on this platform.
export function sameCombo(a: KeyCombo, b: KeyCombo, apple = isApple()) {
  const x = physical(a, apple), y = physical(b, apple)
  return x.key === y.key && x.ctrl === y.ctrl && x.meta === y.meta && x.alt === y.alt && x.shift === y.shift
}

// Whether a keydown is this shortcut. Shift is compared too, except for a
// symbol typed with Shift ("?" is Shift+/ on most layouts) when the shortcut
// doesn't mention Shift.
export function matchesCombo(event: KeyEventLike, combo: KeyCombo | string, apple = isApple()) {
  const target = typeof combo === 'string' ? parseCombo(combo) : combo
  const pressed = comboFromEvent(event, apple)
  if (!target || !pressed) return false
  const symbol = pressed.key.length === 1 && !/[A-Z0-9]/.test(pressed.key)
  if (symbol && !target.shift) pressed.shift = false
  return sameCombo(pressed, target, apple)
}

// The canonical text of a shortcut, platform-neutral where it can be: "Mod+Shift+K".
export function formatComboText(combo: KeyCombo) {
  const parts = [combo.mod && 'Mod', combo.ctrl && 'Ctrl', combo.alt && 'Alt', combo.shift && 'Shift', combo.meta && 'Meta', combo.key]
  return parts.filter(Boolean).join('+')
}

const appleKeys: Record<string, string> = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: '↩', Backspace: '⌫', Delete: '⌦', Tab: '⇥',
  Escape: 'Esc', Space: 'Space', PageUp: 'PgUp', PageDown: 'PgDn',
}
const otherKeys: Record<string, string> = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc', Delete: 'Del', Space: 'Space', PageUp: 'PgUp', PageDown: 'PgDn',
}

// The key caps to draw, one string per key, in each platform's own order:
// ⌃ ⌥ ⇧ ⌘ K on a Mac, Ctrl Alt Shift K elsewhere.
export function formatCombo(combo: KeyCombo, apple = isApple()): string[] {
  const keys = physical(combo, apple)
  const caps = apple
    ? [keys.ctrl && '⌃', keys.alt && '⌥', keys.shift && '⇧', keys.meta && '⌘']
    : [keys.ctrl && 'Ctrl', keys.alt && 'Alt', keys.shift && 'Shift', keys.meta && 'Win']
  const names = apple ? appleKeys : otherKeys
  return [...caps.filter((cap): cap is string => Boolean(cap)), names[combo.key] ?? combo.key]
}

// The value for aria-keyshortcuts: "Control+Shift+K", "Meta+K".
export function ariaKeyShortcuts(combo: KeyCombo, apple = isApple()) {
  const keys = physical(combo, apple)
  const key = combo.key === 'Space' ? 'Space' : combo.key
  return [keys.ctrl && 'Control', keys.alt && 'Alt', keys.shift && 'Shift', keys.meta && 'Meta', key].filter(Boolean).join('+')
}

// Shortcuts the browser or the system keeps for itself, which a page can't
// reliably take: closing, opening and switching tabs and windows, quitting,
// the address bar, reloading.
const reserved = ['Mod+W', 'Mod+T', 'Mod+N', 'Mod+Shift+N', 'Mod+Shift+T', 'Mod+Q', 'Mod+L', 'Mod+R', 'Mod+Tab', 'Mod+Shift+Tab', 'Alt+F4', 'Mod+H', 'Mod+M']
export function isReservedCombo(combo: KeyCombo, apple = isApple()) {
  if (!combo.mod && !combo.ctrl && !combo.alt && !combo.meta && (combo.key === 'Tab' || combo.key === 'Escape')) return true
  return reserved.some(text => {
    const other = parseCombo(text)
    return other ? sameCombo(combo, other, apple) : false
  })
}
