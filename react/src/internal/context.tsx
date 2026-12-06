import { createContext, useContext, useEffect, useLayoutEffect } from 'react'
import type { Density, Direction, ThemeId } from '../theme'
import { defaultMessages, type SlantMessages } from './messages'

export type Politeness = 'polite' | 'assertive'
export type Announce = (message: string, politeness?: Politeness) => void

// What a <Slant> root hands down: its resolved theme, direction and density
// (each inherited from the parent root when not set), the merged strings, and
// the root's announcer. Portals read it to re-apply the theme outside the tree.
export type SlantContextValue = {
  theme?: ThemeId
  dir?: Direction
  density?: Density
  messages: SlantMessages
  announce: Announce
}

export const SlantContext = createContext<SlantContextValue | null>(null)

// useLayoutEffect in the browser, useEffect on the server, where layout
// effects never run and React 18 warns about them.
export const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// Writes a message into a live region: cleared first, then set a beat later,
// so the same message twice is announced twice.
export function speak(region: HTMLElement | null, message: string) {
  if (!region) return
  region.textContent = ''
  window.setTimeout(() => { region.textContent = message }, 50)
}

// Outside any <Slant> root, messages go to two regions made on first use.
let fallbackRegions: Record<Politeness, HTMLElement> | null = null
const fallbackAnnounce: Announce = (message, politeness = 'polite') => {
  if (typeof document === 'undefined') return
  const region = (level: Politeness) => {
    const element = document.createElement('div')
    element.setAttribute('aria-live', level)
    element.dataset.slAnnouncer = level
    element.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap'
    document.body.append(element)
    return element
  }
  fallbackRegions ??= { polite: region('polite'), assertive: region('assertive') }
  speak(fallbackRegions[politeness], message)
}

const outside: SlantContextValue = { messages: defaultMessages, announce: fallbackAnnounce }

// The nearest root's context; outside a root, the defaults (Sage, English, a body-level announcer).
export const useSlant = () => useContext(SlantContext) ?? outside

// Announces a message through the root's persistent live regions: polite by
// default, assertive for errors that must interrupt.
export const useAnnouncer = () => useSlant().announce
