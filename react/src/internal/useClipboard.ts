import { useCallback, useEffect, useRef, useState } from 'react'
import { useSlant } from './context'

export type CopyResult = 'copied' | 'failed'

// Selects an element's text so the reader can copy it themselves: an input's
// or textarea's value, or everything inside any other element.
export function selectText(element: HTMLElement) {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    element.focus()
    element.select()
    return
  }
  const selection = element.ownerDocument.getSelection()
  if (!selection) return
  const range = element.ownerDocument.createRange()
  range.selectNodeContents(element)
  selection.removeAllRanges()
  selection.addRange(range)
}

// Copies text and says so. `copied` stays true for `resetAfter` ms after a
// copy, and "Copied" is announced politely. Where the Clipboard API is
// missing (an insecure origin) or refused (a denied permission), it selects
// the `fallback` element's text, if given, and announces that copying failed
// and the text is selected. `available` is false where the API is missing,
// so a caller can say why up front; it is true on the server and until the
// first effect, so the server render and hydration agree.
export function useClipboard({ resetAfter = 1600, announce: speakIt = true, onCopied }: {
  /** How long `copied` stays true, in milliseconds. */
  resetAfter?: number
  /** Whether to announce the result through the root's announcer. */
  announce?: boolean
  /** Called with the text after a successful copy. */
  onCopied?: (text: string) => void
} = {}) {
  const { messages, announce } = useSlant()
  const [copied, setCopied] = useState(false)
  const [available, setAvailable] = useState(true)
  const timer = useRef(0)
  const alive = useRef(true)
  const latest = useRef({ resetAfter, speakIt, onCopied, messages, announce })
  latest.current = { resetAfter, speakIt, onCopied, messages, announce }

  useEffect(() => {
    alive.current = true
    setAvailable(Boolean(navigator.clipboard?.writeText) && window.isSecureContext !== false)
    return () => { alive.current = false; window.clearTimeout(timer.current) }
  }, [])

  const copy = useCallback(async (text: string, fallback?: HTMLElement | null): Promise<CopyResult> => {
    const { speakIt: speak, messages: strings, announce: say } = latest.current
    try {
      if (!navigator.clipboard?.writeText) throw new Error('No clipboard')
      await navigator.clipboard.writeText(text)
    } catch {
      if (!alive.current) return 'failed'
      if (fallback) selectText(fallback)
      if (speak) say(fallback ? strings.copySelected : strings.copyFailed)
      return 'failed'
    }
    if (!alive.current) return 'copied'
    setCopied(true)
    if (speak) say(strings.copied)
    latest.current.onCopied?.(text)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => { if (alive.current) setCopied(false) }, latest.current.resetAfter)
    return 'copied'
  }, [])

  return { copy, copied, available }
}
