// Small helpers shared by the components. Not exported from the package.

// An id that is safe in an HTML id, an IDREF list and a CSS selector: the
// parts joined with hyphens, every other character replaced. React's useId
// output (":r1:") and arbitrary item ids ("Q3 report") both come out clean.
export const safeId = (...parts: (string | number)[]) =>
  parts.map(String).join('-').replace(/[^A-Za-z0-9_-]/g, '-')

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

// Where `value` sits between `min` and `max`, as 0–100. A non-finite value or
// an empty range gives 0.
export function clampPercent(value: number, min = 0, max = 100) {
  if (!Number.isFinite(value) || !(max > min)) return 0
  return clamp(((value - min) / (max - min)) * 100, 0, 100)
}

// The attributes for a graphic that is named when given a label and hidden
// from assistive technology when not.
export const a11yLabel = (label: string | undefined) =>
  label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true as const }

// The element's resolved text direction, from the nearest dir attribute or the document.
export function isRtl(element: Element | null | undefined) {
  if (!element || typeof getComputedStyle === 'undefined') return false
  return getComputedStyle(element).direction === 'rtl'
}

// The descendants Tab stops on, in tab order (positive tabindex aside, which
// Slant never uses). A negative tabindex leaves an element focusable but no
// stop: a roving group's other items, Calendar's other days. Only the
// attribute counts, as a contenteditable host reports -1 in some browsers.
const tabbableSelector = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'
export function tabbables(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(tabbableSelector))
    .filter(element => !(element.hasAttribute('tabindex') && element.tabIndex < 0))
    .filter(element => !element.closest('[hidden], [inert]') && element.getClientRects().length > 0)
}
