import { useEffect, useRef, type RefObject } from 'react'

export type DismissReason = 'escape' | 'outside' | 'focus-out'

// Open layers, innermost last: only the top one answers Escape, so closing a
// menu inside a dialog leaves the dialog open.
const layers: object[] = []

// Closes an overlay on Escape, a pointer press outside it, or focus moving
// outside it. `inside` lists every element that counts as part of the overlay
// (the floating element and its trigger, say), wherever they sit in the DOM.
export function useDismiss({ open, inside, onDismiss, escape = true, outsidePress = true, focusOut = true }: {
  open: boolean
  inside: RefObject<HTMLElement | null>[]
  onDismiss: (reason: DismissReason) => void
  escape?: boolean
  outsidePress?: boolean
  focusOut?: boolean
}) {
  const latest = useRef({ inside, onDismiss })
  latest.current = { inside, onDismiss }

  useEffect(() => {
    if (!open) return
    const layer = {}
    layers.push(layer)
    const within = (target: EventTarget | null) =>
      target instanceof Node && latest.current.inside.some(ref => ref.current?.contains(target))
    const keydown = (event: KeyboardEvent) => {
      if (!escape || event.key !== 'Escape' || event.defaultPrevented || layers[layers.length - 1] !== layer) return
      event.preventDefault()
      latest.current.onDismiss('escape')
    }
    const pointerdown = (event: PointerEvent) => {
      if (outsidePress && !within(event.target)) latest.current.onDismiss('outside')
    }
    const focusin = (event: FocusEvent) => {
      if (focusOut && !within(event.target)) latest.current.onDismiss('focus-out')
    }
    document.addEventListener('keydown', keydown)
    document.addEventListener('pointerdown', pointerdown, true)
    document.addEventListener('focusin', focusin)
    return () => {
      layers.splice(layers.indexOf(layer), 1)
      document.removeEventListener('keydown', keydown)
      document.removeEventListener('pointerdown', pointerdown, true)
      document.removeEventListener('focusin', focusin)
    }
  }, [open, escape, outsidePress, focusOut])
}
