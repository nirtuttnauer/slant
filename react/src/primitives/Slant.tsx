import { forwardRef, useCallback, useContext, useMemo, useRef, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { defaultMessages, SlantContext, speak, type Announce, type SlantContextValue, type SlantMessages } from '../internal'
import type { Density, Direction, ThemeId } from '../theme'

export type SlantProps = HTMLAttributes<HTMLElement> & {
  /**
   * The theme for this subtree. A nested root without one keeps its parent's
   * theme; the outermost root falls back to Sage.
   */
  theme?: ThemeId
  /** Text direction for the subtree. Inherited from the parent root, else from the document. */
  dir?: Direction
  /**
   * Control heights for the subtree: compact, regular or comfortable.
   * Inherited from the parent root.
   * @default 'regular'
   */
  density?: Density
  /** Replaces any of Slant's built-in English strings; merged over the parent root's. */
  messages?: Partial<SlantMessages>
  /** The element to render. */
  as?: 'div' | 'section' | 'article' | 'main' | 'aside' | 'span'
}

// The themed root. Everything inside reads the --sl-* tokens it sets, and the
// context it provides: theme, direction, density, strings, and an announcer.
// The outermost root renders the announcer's two live regions; nested roots
// share them.
export const Slant = forwardRef<HTMLElement, SlantProps>(function Slant(
  { theme, dir, density, messages, as: Tag = 'div', className, children, ...rest }, ref,
) {
  const parent = useContext(SlantContext)
  const polite = useRef<HTMLSpanElement>(null)
  const assertive = useRef<HTMLSpanElement>(null)
  const own = useCallback<Announce>((message, politeness = 'polite') =>
    speak(politeness === 'assertive' ? assertive.current : polite.current, message), [])
  const announce = parent?.announce ?? own

  const base = parent?.messages ?? defaultMessages
  const merged = useMemo(() => messages ? { ...base, ...messages } : base, [base, messages])
  const themeValue = theme ?? parent?.theme, dirValue = dir ?? parent?.dir, densityValue = density ?? parent?.density
  const value = useMemo<SlantContextValue>(() => ({ theme: themeValue, dir: dirValue, density: densityValue, messages: merged, announce }),
    [themeValue, dirValue, densityValue, merged, announce])

  return <SlantContext.Provider value={value}>
    <Tag ref={ref as never} className={cx('slant', className)} data-theme={theme} data-density={density} dir={dir} {...rest}>
      {children}
      {!parent && <>
        <span ref={polite} className="sl-sr" aria-live="polite" data-sl-announcer="polite" />
        <span ref={assertive} className="sl-sr" aria-live="assertive" data-sl-announcer="assertive" />
      </>}
    </Tag>
  </SlantContext.Provider>
})
