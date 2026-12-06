import { forwardRef, useContext, useEffect } from 'react'
import { cx } from '../cx'
import { isRtl } from '../internal'
import { DismissButton } from '../internal/DismissButton'
import { Body, Close, Confirm, Footer, Modal, ModalContext, Title, type DialogProps } from './modal'

export type DrawerSide = 'start' | 'end' | 'bottom'

export type DrawerProps = DialogProps & {
  /**
   * The screen edge it slides in from. `start` and `end` are inline edges, so they swap on a
   * right-to-left page; `bottom` makes it a bottom sheet with a grab bar.
   */
  side?: DrawerSide
  /**
   * `attached` fills its edge. `floating` stands clear of it, rounded on every corner, with a close
   * button in its top corner, and a touch drag towards its edge dismisses it.
   */
  variant?: 'attached' | 'floating'
  /**
   * The accessible name of the floating variant's close button.
   * @default messages.dismiss ('Dismiss')
   */
  dismissLabel?: string
}

// How far a drag must carry the sheet to dismiss it, as a share of its size,
// and how fast a shorter flick must be moving at the end, in px per ms.
const dismissShare = 0.3
const flickSpeed = 0.5

// Whether a touch here belongs to something else: the Body or another box
// that scrolls, a text field, or a layer portaled into the sheet.
function ownedElsewhere(target: EventTarget | null, sheet: HTMLElement) {
  for (let node = target instanceof Element ? target : null; node && node !== sheet; node = node.parentElement) {
    if (node.matches('.sl-dialog-body, .sl-portal, input, textarea, select, [contenteditable="true"]')) return true
    const style = getComputedStyle(node)
    if (/auto|scroll/.test(style.overflowY) && node.scrollHeight > node.clientHeight) return true
    if (/auto|scroll/.test(style.overflowX) && node.scrollWidth > node.clientWidth) return true
  }
  return false
}

type Drag = { id: number; from: number; sign: number; size: number; moving: boolean; distance: number; samples: { t: number; d: number }[] }

// The floating sheet's extras: a close button for the keyboard and the
// pointer, and a touch or pen drag that carries the sheet towards its edge
// (never away from it) and dismisses it when let go far enough or fast.
function Sheet({ side, dismissLabel }: { side: DrawerSide; dismissLabel?: string }) {
  const modal = useContext(ModalContext)
  const sheet = modal?.element
  const close = modal?.close

  useEffect(() => {
    if (!sheet || !close) return
    const vertical = side === 'bottom'
    const position = (event: PointerEvent) => vertical ? event.clientY : event.clientX
    let drag: Drag | null = null
    // Letting go without dismissing springs back through the CSS transition.
    const reset = () => {
      drag = null
      delete sheet.dataset.dragging
      sheet.style.transform = ''
    }
    const down = (event: PointerEvent) => {
      // A mouse has the close button, the backdrop and Escape.
      if (event.pointerType === 'mouse' || !event.isPrimary || ownedElsewhere(event.target, sheet)) return
      const box = sheet.getBoundingClientRect()
      // Towards its edge: down, or along the inline axis to its own side.
      const sign = vertical || (side === 'end') !== isRtl(sheet) ? 1 : -1
      drag = { id: event.pointerId, from: position(event), sign, size: vertical ? box.height : box.width, moving: false, distance: 0, samples: [{ t: event.timeStamp, d: 0 }] }
    }
    const move = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return
      const travel = (position(event) - drag.from) * drag.sign
      if (!drag.moving) {
        // A little slop first, so a tap on a button stays a click.
        if (Math.abs(travel) < 6) return
        drag.moving = true
        sheet.dataset.dragging = ''
        // Throws for a pointer the browser doesn't track; the drag works without capture too.
        try { sheet.setPointerCapture(event.pointerId) } catch { /* not capturable */ }
      }
      drag.distance = Math.max(0, travel)
      drag.samples = [...drag.samples.slice(-1), { t: event.timeStamp, d: drag.distance }]
      sheet.style.transform = `translate${vertical ? 'Y' : 'X'}(${drag.distance * drag.sign}px)`
    }
    const up = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return
      const { moving, distance, size, samples: [previous, last] } = drag
      reset()
      if (!moving) return
      // The speed of the last move, unless the finger then rested before lifting.
      const speed = last && event.timeStamp - last.t < 100 ? (last.d - previous.d) / Math.max(1, last.t - previous.t) : 0
      if (distance > size * dismissShare || speed > flickSpeed) close()
    }
    const cancel = (event: PointerEvent) => { if (drag?.id === event.pointerId) reset() }

    sheet.addEventListener('pointerdown', down)
    sheet.addEventListener('pointermove', move)
    sheet.addEventListener('pointerup', up)
    sheet.addEventListener('pointercancel', cancel)
    return () => {
      sheet.removeEventListener('pointerdown', down)
      sheet.removeEventListener('pointermove', move)
      sheet.removeEventListener('pointerup', up)
      sheet.removeEventListener('pointercancel', cancel)
      reset()
    }
  }, [sheet, close, side])

  return <DismissButton className="sl-drawer-dismiss" label={dismissLabel} onClick={close} />
}

// Dialog's modal on a screen edge: the same behaviour, parts and props, plus
// the side it slides in from and whether it floats clear of it. The ref and
// other attributes go on the <dialog>.
export const Drawer = Object.assign(forwardRef<HTMLDialogElement, DrawerProps>(function Drawer(
  { side = 'end', variant = 'attached', dismissLabel, className, children, ...rest }, ref,
) {
  return <Modal ref={ref} className={cx('sl-drawer', className)} data-side={side} data-variant={variant} {...rest}>
    {children}
    {variant === 'floating' && <Sheet side={side} dismissLabel={dismissLabel} />}
  </Modal>
}), { Title, Body, Footer, Close, Confirm })
