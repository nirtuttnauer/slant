import { createContext, useContext, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useIsomorphicLayoutEffect, useSlant } from './context'

export type PortalProps = {
  children?: ReactNode
  // Where the host goes; the nearest PortalContainer, else document.body.
  container?: HTMLElement | null
  // Extra classes on the host, e.g. to lift a layer above the dropdown z-index.
  className?: string
}

// Where portals inside a subtree put their hosts. A modal <dialog> provides
// itself: it sits in the browser's top layer and makes the rest of the page
// inert, so a menu or tooltip portaled to the body would draw behind it and
// ignore the pointer.
export const PortalContainer = createContext<HTMLElement | null>(null)

// Renders its children at the end of the body (or `container`), inside a host
// that is itself a Slant root carrying the nearest root's theme, direction and
// density, so the --sl-* tokens and the theme survive leaving the tree.
// Nothing renders on the server; overlays open on the client.
export function Portal({ children, container, className }: PortalProps) {
  const { theme, dir, density } = useSlant()
  const nearest = useContext(PortalContainer)
  const target = container ?? nearest
  const [host] = useState(() => typeof document === 'undefined' ? null : document.createElement('div'))

  useIsomorphicLayoutEffect(() => {
    if (!host) return
    host.className = className ? `slant sl-portal ${className}` : 'slant sl-portal'
    if (theme) host.dataset.theme = theme
    else delete host.dataset.theme
    if (density) host.dataset.density = density
    else delete host.dataset.density
    if (dir) host.dir = dir
    else host.removeAttribute('dir')
  }, [host, theme, dir, density, className])

  useIsomorphicLayoutEffect(() => {
    if (!host) return
    ;(target ?? document.body).append(host)
    return () => host.remove()
  }, [host, target])

  return host ? createPortal(children, host) : null
}
