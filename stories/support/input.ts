import { userEvent } from 'storybook/test'

export const inVitest = () => Boolean((globalThis as { __vitest_browser__?: boolean }).__vitest_browser__)

// Keys and clicks as the browser's own input in the vitest run (Playwright:
// trusted events, hit-tested). A synthetic Escape never reaches the browser's
// dialog handling, and a synthetic click lands even on an element covered or
// made inert, so neither could show what a person would get. In Storybook's
// UI, storybook/test's synthetic events.
export async function press(keys: string) {
  if (!inVitest()) return userEvent.keyboard(keys)
  const { userEvent: browser } = await import('vitest/browser')
  await browser.keyboard(keys)
}

export async function realClick(element: Element) {
  if (!inVitest()) return userEvent.click(element)
  const { userEvent: browser } = await import('vitest/browser')
  await browser.click(element)
}

// Moves the real pointer onto the middle of an element, in one step, as a
// mouse would: Chrome sends the pointer events, hit-tested, and updates
// :hover. Leave with parkPointer. In Storybook's UI, storybook/test's
// synthetic hover.
export async function realHover(element: Element) {
  if (!inVitest()) return userEvent.hover(element)
  const { userEvent: browser } = await import('vitest/browser')
  await browser.hover(element)
}

// Moves the real pointer to the page's top-left corner, clear of any story's
// content (the stories sit inside padding). A real click leaves the pointer
// where it clicked, and Chrome sends hover again when the layout moves under
// a still pointer, so one left over the next story's controls could hover
// them mid-test: a Rating previewing a mark, a menu item taking focus. Every
// story starts with it parked here (.storybook/preview.tsx). Outside the
// vitest run there is no real pointer to move.
export async function parkPointer() {
  if (!inVitest()) return
  const { userEvent: browser } = await import('vitest/browser')
  const spot = document.createElement('div')
  spot.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;z-index:2147483647'
  document.body.append(spot)
  try {
    await browser.hover(spot)
  } finally {
    spot.remove()
  }
}
