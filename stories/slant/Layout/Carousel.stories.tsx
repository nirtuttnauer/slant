import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Card, Carousel, Input, Slant, Stack, Text } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, spyOn, userEvent, waitFor, within } from 'storybook/test'
import { inVitest, parkPointer, press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const titles = ['Checkpoints', 'Review', 'Handoff', 'Presence']
const slides = (props?: { tabIndex?: number }) => titles.map(title => <Carousel.Slide key={title} {...props}>
  <Card title={title}><Text>What {title.toLowerCase()} does, in a sentence.</Text></Card>
</Carousel.Slide>)

const meta = {
  title: 'Slant/Layout/Carousel',
  component: Carousel,
  subcomponents: { 'Carousel.Slide': Carousel.Slide },
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Release highlights', onValueChange: fn() },
  render: args => <Carousel {...args}>{slides()}</Carousel>,
} satisfies Meta<typeof Carousel>
export default meta
type Story = StoryObj<typeof meta>

const trackIn = (canvasElement: HTMLElement) => canvasElement.querySelector('.sl-carousel-track') as HTMLElement
// Every slide, inert ones included (they're out of the accessibility tree).
const slidesIn = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-carousel-slide'))
const current = (canvasElement: HTMLElement) => within(canvasElement).getAllByRole('button', { name: /^Slide \d$/ })
  .filter(button => button.getAttribute('aria-current') === 'true').map(button => button.getAttribute('aria-label'))
// The track has scrolled so this slide's start meets its own (left in LTR, right in RTL).
const settledOn = async (canvasElement: HTMLElement, index: number) => {
  const track = trackIn(canvasElement), slide = slidesIn(canvasElement)[index]
  const rtl = getComputedStyle(track).direction === 'rtl'
  await waitFor(() => {
    const t = track.getBoundingClientRect(), s = slide.getBoundingClientRect()
    expect(Math.abs(rtl ? t.right - s.right : s.left - t.left)).toBeLessThan(2)
  }, { timeout: 3000 })
}
const frames = (count: number) => new Promise<void>(resolve => {
  const next = (left: number) => left ? requestAnimationFrame(() => next(left - 1)) : resolve()
  next(count)
})

export const Playground: Story = {}

// The APG names: a labelled carousel section of slides named "n of count",
// a focusable live track, and the slides out of view inert.
export const SlideLabels: Story = {
  name: 'Slide labels',
  render: args => <Carousel {...args}>
    {slides().slice(0, 3)}
    <Carousel.Slide aria-label="Presence, coming soon"><Card title="Presence"><Text>Who is here.</Text></Card></Carousel.Slide>
  </Carousel>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = canvas.getByRole('region', { name: 'Release highlights' })
    await expect(root.tagName).toBe('SECTION')
    await expect(root).toHaveAttribute('aria-roledescription', 'carousel')
    const groups = canvas.getAllByRole('group')
    await expect(groups.map(group => group.getAttribute('aria-label'))).toEqual(['1 of 4', '2 of 4', '3 of 4', 'Presence, coming soon'])
    for (const group of groups) await expect(group).toHaveAttribute('aria-roledescription', 'slide')
    const track = trackIn(canvasElement)
    await expect(track).toHaveAttribute('aria-live', 'polite')
    await expect(track).toHaveAttribute('tabindex', '0')
    await expect(slidesIn(canvasElement).map(slide => slide.inert)).toEqual([false, true, true, true])
    for (const button of canvas.getAllByRole('button')) await expect(button).toHaveAttribute('aria-controls', track.id)
  },
}

// Next and previous move one slide and scroll the track to it; at the ends
// they're disabled, and a focused one hands focus to the other.
export const NextAndPrevious: Story = {
  name: 'Next and previous',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const previous = canvas.getByRole('button', { name: 'Previous slide' })
    const next = canvas.getByRole('button', { name: 'Next slide' })
    await expect(previous).toBeDisabled()
    await expect(current(canvasElement)).toEqual(['Slide 1'])
    await userEvent.click(next)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1)
    await expect(current(canvasElement)).toEqual(['Slide 2'])
    await expect(previous).toBeEnabled()
    await expect(slidesIn(canvasElement).map(slide => slide.inert)).toEqual([true, false, true, true])
    await settledOn(canvasElement, 1)
    await userEvent.click(next)
    await userEvent.click(next)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(3)
    await expect(next).toBeDisabled()
    await expect(previous).toHaveFocus()
    await settledOn(canvasElement, 3)
    await userEvent.click(previous)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(2)
    await expect(next).toBeEnabled()
    await settledOn(canvasElement, 2)
    // The settled scroll doesn't report again.
    await expect(args.onValueChange).toHaveBeenCalledTimes(4)
  },
}

// With `loop`, previous at the start goes to the end and next at the end to the start.
export const Loop: Story = {
  args: { loop: true },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const previous = canvas.getByRole('button', { name: 'Previous slide' })
    await expect(previous).toBeEnabled()
    await userEvent.click(previous)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(3)
    await expect(current(canvasElement)).toEqual(['Slide 4'])
    await settledOn(canvasElement, 3)
    const next = canvas.getByRole('button', { name: 'Next slide' })
    await expect(next).toBeEnabled()
    await userEvent.click(next)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(0)
    await settledOn(canvasElement, 0)
  },
}

// One indicator per position, named for its slide; the current one has aria-current.
export const Indicators: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const indicators = canvas.getAllByRole('button', { name: /^Slide \d$/ })
    await expect(indicators.map(button => button.getAttribute('aria-label'))).toEqual(['Slide 1', 'Slide 2', 'Slide 3', 'Slide 4'])
    await userEvent.click(canvas.getByRole('button', { name: 'Slide 3' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(2)
    await expect(current(canvasElement)).toEqual(['Slide 3'])
    await expect(indicators.filter(button => button.hasAttribute('aria-current'))).toHaveLength(1)
    await settledOn(canvasElement, 2)
    // A smooth scroll past slide 2 on its way didn't report it.
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
  },
}

export const NoIndicators: Story = {
  name: 'Without indicators',
  args: { indicators: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.queryAllByRole('button', { name: /^Slide \d$/ })).toHaveLength(0)
    await expect(canvas.getAllByRole('button')).toHaveLength(2)
  },
}

// The value follows the reader's own scrolling (touch, a trackpad).
export const FollowsScroll: Story = {
  name: 'Follows a scroll',
  play: async ({ canvasElement, args }) => {
    const track = trackIn(canvasElement)
    const third = slidesIn(canvasElement)[2]
    track.scrollLeft = third.offsetLeft
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith(2), { timeout: 3000 })
    await expect(current(canvasElement)).toEqual(['Slide 3'])
    await expect(third.inert).toBe(false)
    await expect(within(canvasElement).getByRole('button', { name: 'Next slide' })).toBeEnabled()
    track.scrollLeft = 0
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith(0), { timeout: 3000 })
    await expect(within(canvasElement).getByRole('button', { name: 'Previous slide' })).toBeDisabled()
  },
}

// Left and Right on the focused track step through the slides; on a focused
// slide, focus follows to the new one; inside a slide's own control the keys
// are the control's.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  render: args => <Carousel {...args}>
    {slides({ tabIndex: 0 }).slice(0, 3)}
    <Carousel.Slide tabIndex={0}><Input aria-label="Note" defaultValue="Draft" /></Carousel.Slide>
  </Carousel>,
  play: async ({ canvasElement, args }) => {
    const track = trackIn(canvasElement)
    track.focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowRight}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1)
    await expect(track).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(0)
    await settledOn(canvasElement, 0)
    slidesIn(canvasElement)[0].focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(3)
    await expect(slidesIn(canvasElement)[3]).toHaveFocus()
    await settledOn(canvasElement, 3)
    const note = within(canvasElement).getByRole('textbox', { name: 'Note' })
    note.focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(args.onValueChange).toHaveBeenCalledTimes(5)
    await expect(note).toHaveFocus()
  },
}

// A main thread held up mid-scroll (a busy page, a loaded machine) draws no
// frames and hears no scroll events while the scroll goes on. That pause
// isn't taken for the end of the move: nothing in between is reported, and
// the track lands on the slide.
export const BusyMainThread: Story = {
  name: 'Busy main thread',
  play: async ({ canvasElement, args }) => {
    const track = trackIn(canvasElement)
    // Once the track starts moving, the main thread is held for 250 ms, past
    // the 150 ms a still track is given.
    const hold = () => {
      if (track.scrollLeft === 0) return
      track.removeEventListener('scroll', hold)
      const end = performance.now() + 250
      while (performance.now() < end) { /* held */ }
    }
    track.addEventListener('scroll', hold)
    track.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(2)
    await settledOn(canvasElement, 2)
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)
  },
}

// A move undone before its first frame stops the scroll it started: the
// track stays on the first slide, and nothing more is reported. Both presses
// are sent at once, since userEvent waits a task between keys, and a frame
// can come in that gap.
export const UndoneAtOnce: Story = {
  name: 'Undone before it moves',
  play: async ({ canvasElement, args }) => {
    const track = trackIn(canvasElement)
    track.focus()
    const press = (key: string) => track.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    press('ArrowRight')
    // Only a microtask, in which React renders the first press.
    await Promise.resolve()
    press('ArrowLeft')
    await expect(args.onValueChange).toHaveBeenNthCalledWith(1, 1)
    await expect(args.onValueChange).toHaveBeenNthCalledWith(2, 0)
    // A smooth scroll moves the track within a frame or two of starting.
    await frames(10)
    await expect(track.scrollLeft).toBe(0)
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)
  },
}

// The reader's own scrolling takes over from a move under way: the track
// settles where they leave it, and isn't sent on to the move's slide.
export const ReaderTakesOver: Story = {
  name: 'Reader takes over',
  play: async ({ canvasElement, args }) => {
    const track = trackIn(canvasElement)
    track.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1)
    // A wheel turned on the track, and the scroll it makes, before the move lands.
    track.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaX: 2000 }))
    track.scrollLeft = slidesIn(canvasElement)[3].offsetLeft
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith(3), { timeout: 3000 })
    await settledOn(canvasElement, 3)
  },
}

// Right to left: the track runs from the right, so ArrowLeft moves on and
// ArrowRight back, previous sits right of next with its chevron mirrored, and
// the track scrolls into negative scrollLeft.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Carousel {...args}>{slides()}</Carousel></Slant>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const previous = canvas.getByRole('button', { name: 'Previous slide' })
    const next = canvas.getByRole('button', { name: 'Next slide' })
    await expect(previous.getBoundingClientRect().left).toBeGreaterThan(next.getBoundingClientRect().left)
    await expect(getComputedStyle(previous.querySelector('.sl-carousel-chevron') as Element).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)')
    const [first, second] = slidesIn(canvasElement)
    await expect(second.getBoundingClientRect().right).toBeLessThanOrEqual(first.getBoundingClientRect().left + 1)
    const track = trackIn(canvasElement)
    track.focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1)
    await settledOn(canvasElement, 1)
    await expect(track.scrollLeft).toBeLessThan(0)
    await userEvent.keyboard('{ArrowRight}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(0)
    await settledOn(canvasElement, 0)
    await userEvent.click(next)
    await userEvent.click(next)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(2)
    await settledOn(canvasElement, 2)
    // A reader's scroll toward the end (leftward) is followed too. The wheel
    // event marks it as theirs: without it, a scroll that starts while the
    // click's move is still settling reads as that move falling short.
    track.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaX: -2000 }))
    track.scrollLeft = -track.scrollWidth
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith(3), { timeout: 3000 })
  },
}

// Moving checks prefers-reduced-motion as it scrolls: smooth normally, an
// instant jump when the reader asks for less motion. The track's scrollTo is
// spied, and matchMedia answers the motion query as each part needs.
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const track = trackIn(canvasElement)
    const scrollTo = spyOn(track, 'scrollTo')
    const realMatchMedia = window.matchMedia.bind(window)
    let reduce = false
    const matchMedia = spyOn(window, 'matchMedia').mockImplementation(query => query.includes('prefers-reduced-motion')
      ? { matches: reduce, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false }
      : realMatchMedia(query))
    try {
      await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }))
      await expect(scrollTo).toHaveBeenLastCalledWith({ left: slidesIn(canvasElement)[1].offsetLeft, behavior: 'smooth' })
      await settledOn(canvasElement, 1)
      reduce = true
      await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }))
      await expect(scrollTo).toHaveBeenLastCalledWith({ left: slidesIn(canvasElement)[2].offsetLeft, behavior: 'auto' })
      await settledOn(canvasElement, 2)
      // Never the page: only the track's own scrollTo moved anything.
      await expect(scrollTo).toHaveBeenCalledTimes(2)
    } finally {
      matchMedia.mockRestore()
      scrollTo.mockRestore()
    }
  },
}

// Two at a time: one position fewer than slides would leave room for, and
// both slides in view are live.
export const PerView: Story = {
  name: 'Two per view',
  args: { perView: 2 },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getAllByRole('button', { name: /^Slide \d$/ })).toHaveLength(3)
    await expect(slidesIn(canvasElement).map(slide => slide.inert)).toEqual([false, false, true, true])
    const track = trackIn(canvasElement).getBoundingClientRect(), [first] = slidesIn(canvasElement)
    await expect(first.getBoundingClientRect().width).toBeCloseTo((track.width - 12) / 2, 0)
    const next = canvas.getByRole('button', { name: 'Next slide' })
    await userEvent.click(next)
    await userEvent.click(next)
    await expect(args.onValueChange).toHaveBeenLastCalledWith(2)
    await expect(next).toBeDisabled()
    await expect(slidesIn(canvasElement).map(slide => slide.inert)).toEqual([true, true, false, false])
    await settledOn(canvasElement, 2)
  },
}

// Controlled: the parent's value scrolls the track, and a parent that turns
// a change down keeps the carousel where it was.
const onChange = fn()
function Controlled() {
  const [index, setIndex] = useState(0)
  return <Stack gap={10}>
    <Carousel label="Release highlights" value={index} onValueChange={next => { setIndex(next); onChange(next) }}>{slides()}</Carousel>
    <Button onClick={() => setIndex(2)}>Show Handoff</Button>
    <Carousel label="Pinned" value={0} onValueChange={onChange} indicators={false}>{slides()}</Carousel>
  </Stack>
}
export const ControlledValue: Story = {
  name: 'Controlled',
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    onChange.mockClear()
    const canvas = within(canvasElement)
    const [highlights, pinned] = Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-carousel'))
    await userEvent.click(canvas.getByRole('button', { name: 'Show Handoff' }))
    await expect(current(highlights)).toEqual(['Slide 3'])
    await settledOn(highlights, 2)
    await expect(onChange).not.toHaveBeenCalled()
    await userEvent.click(within(highlights).getByRole('button', { name: 'Next slide' }))
    await expect(onChange).toHaveBeenLastCalledWith(3)
    await expect(current(highlights)).toEqual(['Slide 4'])
    onChange.mockClear()
    await userEvent.click(within(pinned).getByRole('button', { name: 'Next slide' }))
    await expect(onChange).toHaveBeenLastCalledWith(1)
    await expect(within(pinned).getByRole('button', { name: 'Previous slide' })).toBeDisabled()
    await expect(trackIn(pinned).scrollLeft).toBe(0)
  },
}

// Uncontrolled from a defaultValue: the track starts there, without animating.
export const Uncontrolled: Story = {
  args: { defaultValue: 2 },
  play: async ({ canvasElement, args }) => {
    await expect(current(canvasElement)).toEqual(['Slide 3'])
    await expect(trackIn(canvasElement).scrollLeft).toBeCloseTo(slidesIn(canvasElement)[2].offsetLeft, 0)
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Previous slide' }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1)
    await expect(current(canvasElement)).toEqual(['Slide 2'])
  },
}

// The refs reach the section and each slide, and className and other attributes land on them.
const refs = { root: createRef<HTMLElement>(), slide: createRef<HTMLDivElement>() }
export const Ref: Story = {
  render: args => <Carousel {...args} ref={refs.root} className="highlights" data-testid="highlights">
    <Carousel.Slide ref={refs.slide} className="first"><Text>One</Text></Carousel.Slide>
    <Carousel.Slide><Text>Two</Text></Carousel.Slide>
  </Carousel>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('region', { name: 'Release highlights' })
    await expect(refs.root.current).toBe(root)
    await expect(root).toHaveClass('sl-carousel', 'highlights')
    await expect(root).toHaveAttribute('data-testid', 'highlights')
    await expect(refs.slide.current).toHaveClass('sl-carousel-slide', 'first')
    await expect(refs.slide.current).toHaveAttribute('aria-label', '1 of 2')
  },
}

// Autoplay. The stories use a short interval and wait on what it does.
const tick = 400
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const rotationIn = (canvasElement: HTMLElement) => canvasElement.querySelector<HTMLButtonElement>('.sl-carousel-rotation')
// The real pointer over an element, and off the story again. Outside the
// vitest run, storybook/test's synthetic pointer events.
async function hover(element: Element) {
  if (!inVitest()) return userEvent.hover(element)
  const { userEvent: browser } = await import('vitest/browser')
  await browser.hover(element)
}
async function unhover(element: Element) {
  if (!inVitest()) return userEvent.unhover(element)
  await parkPointer()
}
// Nothing more is reported for a few intervals.
const holds = async (spy: ReturnType<typeof fn>, intervals = 3) => {
  const calls = spy.mock.calls.length
  await wait(tick * intervals)
  await expect(spy).toHaveBeenCalledTimes(calls)
}

// With autoplay, the carousel moves on every interval, wrapping from the last
// slide to the first, and the track's live region is off while it does.
export const Autoplay: Story = {
  name: 'Autoplay advances and wraps',
  args: { autoplay: tick },
  play: async ({ canvasElement, args }) => {
    const track = trackIn(canvasElement)
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'off'))
    await waitFor(() => expect(args.onValueChange).toHaveBeenCalledTimes(4), { timeout: tick * 4 + 3000 })
    await expect((args.onValueChange as ReturnType<typeof fn>).mock.calls.map(([index]) => index)).toEqual([1, 2, 3, 0])
    await expect(rotationIn(canvasElement)).toHaveAccessibleName('Stop automatic slide show')
    await expect(rotationIn(canvasElement)).toHaveAttribute('data-variant', 'ghost')
    await expect(canvasElement.querySelector('.sl-carousel')).toHaveAttribute('data-autoplay', '')
  },
}

// `autoplay` true waits 5000 ms; 0 or false is no autoplay: no button, no data-autoplay.
export const AutoplayDefault: Story = {
  name: 'Autoplay interval',
  render: args => <Stack gap={10}>
    <Carousel {...args} label="Every five seconds" autoplay>{slides()}</Carousel>
    <Carousel {...args} label="Off" autoplay={0}>{slides()}</Carousel>
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const [five, off] = Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-carousel'))
    await expect(five).toHaveAttribute('data-autoplay', '')
    await waitFor(() => expect(trackIn(five)).toHaveAttribute('aria-live', 'off'))
    await expect(off).not.toHaveAttribute('data-autoplay')
    await expect(rotationIn(off)).toBeNull()
    await expect(trackIn(off)).toHaveAttribute('aria-live', 'polite')
    await wait(1200)
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// It pauses (playing stays on) while the pointer is over the carousel, and
// goes on once it leaves. Over the play/pause button it doesn't pause.
export const PausesOnHover: Story = {
  name: 'Autoplay pauses on hover',
  args: { autoplay: tick, onPlayingChange: fn() },
  play: async ({ canvasElement, args }) => {
    const track = trackIn(canvasElement)
    const onValueChange = args.onValueChange as ReturnType<typeof fn>
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'off'))
    await hover(track)
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'polite'))
    await holds(onValueChange)
    await expect(rotationIn(canvasElement)).toHaveAccessibleName('Stop automatic slide show')
    await unhover(track)
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'off'))
    const calls = onValueChange.mock.calls.length
    await waitFor(() => expect(onValueChange.mock.calls.length).toBeGreaterThan(calls), { timeout: tick + 2000 })

    const rotation = rotationIn(canvasElement)
    if (!rotation) throw new Error('No play/pause button')
    await hover(rotation)
    await expect(track).toHaveAttribute('aria-live', 'off')
    const before = onValueChange.mock.calls.length
    await waitFor(() => expect(onValueChange.mock.calls.length).toBeGreaterThan(before), { timeout: tick + 2000 })
    await unhover(rotation)
    await expect(args.onPlayingChange).not.toHaveBeenCalled()
  },
}

// It pauses while focus is anywhere inside it, and goes on once focus leaves.
// Focus on the play/pause button itself doesn't pause it.
export const PausesOnFocus: Story = {
  name: 'Autoplay pauses on focus',
  args: { autoplay: tick },
  render: args => <Stack gap={10}><Carousel {...args}>{slides()}</Carousel><Button>Elsewhere</Button></Stack>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const track = trackIn(canvasElement)
    const onValueChange = args.onValueChange as ReturnType<typeof fn>
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'off'))
    track.focus()
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'polite'))
    await holds(onValueChange)
    canvas.getByRole('button', { name: 'Next slide' }).focus()
    await holds(onValueChange, 2)
    canvas.getByRole('button', { name: 'Elsewhere' }).focus()
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'off'))
    const calls = onValueChange.mock.calls.length
    await waitFor(() => expect(onValueChange.mock.calls.length).toBeGreaterThan(calls), { timeout: tick + 2000 })

    rotationIn(canvasElement)?.focus()
    await expect(track).toHaveAttribute('aria-live', 'off')
    const before = onValueChange.mock.calls.length
    await waitFor(() => expect(onValueChange.mock.calls.length).toBeGreaterThan(before), { timeout: tick + 2000 })
  },
}

// It pauses while the page is hidden.
export const PausesWhenHidden: Story = {
  name: 'Autoplay pauses while hidden',
  args: { autoplay: tick },
  play: async ({ canvasElement, args }) => {
    const track = trackIn(canvasElement)
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'off'))
    // The page's own visibilityState, shadowed for a moment.
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    try {
      document.dispatchEvent(new Event('visibilitychange'))
      await waitFor(() => expect(track).toHaveAttribute('aria-live', 'polite'))
      await holds(args.onValueChange as ReturnType<typeof fn>)
    } finally {
      delete (document as { visibilityState?: DocumentVisibilityState }).visibilityState
      document.dispatchEvent(new Event('visibilitychange'))
    }
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'off'))
  },
}

// The play/pause button stops and starts the rotation and asks through
// onPlayingChange; its name says what a press will do. A click, Enter and
// Space press it, and focus stays on it.
export const PlayPause: Story = {
  name: 'Play and pause',
  args: { autoplay: tick, onPlayingChange: fn() },
  play: async ({ canvasElement, args }) => {
    const track = trackIn(canvasElement)
    const onValueChange = args.onValueChange as ReturnType<typeof fn>
    const rotation = rotationIn(canvasElement)
    if (!rotation) throw new Error('No play/pause button')
    await expect(rotation).toHaveAccessibleName('Stop automatic slide show')
    await expect(rotation).toHaveAttribute('aria-controls', track.id)
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'off'))

    await realClick(rotation)
    await expect(args.onPlayingChange).toHaveBeenLastCalledWith(false)
    await expect(rotation).toHaveAccessibleName('Start automatic slide show')
    await expect(track).toHaveAttribute('aria-live', 'polite')
    await holds(onValueChange)

    rotation.focus()
    await press('{Enter}')
    await expect(args.onPlayingChange).toHaveBeenLastCalledWith(true)
    await expect(rotation).toHaveAccessibleName('Stop automatic slide show')
    await expect(rotation).toHaveFocus()
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'off'))
    const calls = onValueChange.mock.calls.length
    await waitFor(() => expect(onValueChange.mock.calls.length).toBeGreaterThan(calls), { timeout: tick + 2000 })

    await press(' ')
    await expect(args.onPlayingChange).toHaveBeenLastCalledWith(false)
    await expect(rotation).toHaveAccessibleName('Start automatic slide show')
    await expect(args.onPlayingChange).toHaveBeenCalledTimes(3)
    await holds(onValueChange)
  },
}

// The play/pause button is the first control in the tab order (the APG's
// rule), though it's drawn at the start of the controls row, under the track.
export const PlayFirst: Story = {
  name: 'Play/pause comes first',
  args: { autoplay: tick },
  render: args => <Stack gap={10}><Button>Before</Button><Carousel {...args}>{slides()}</Carousel></Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = canvasElement.querySelector('.sl-carousel') as HTMLElement
    const rotation = rotationIn(canvasElement)
    await expect(root.firstElementChild).toBe(rotation)
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await expect(rotation).toHaveFocus()
    await press('{Tab}')
    await expect(trackIn(canvasElement)).toHaveFocus()
    const button = rotation?.getBoundingClientRect(), track = trackIn(canvasElement).getBoundingClientRect()
    const indicators = root.querySelector('.sl-carousel-indicators')?.getBoundingClientRect()
    if (!button || !indicators) throw new Error('Missing a part')
    await expect(button.top).toBeGreaterThanOrEqual(track.bottom)
    await expect(Math.abs(button.left - track.left)).toBeLessThan(1)
    await expect(button.right).toBeLessThanOrEqual(indicators.left)
    await expect(Math.abs((button.top + button.bottom) / 2 - (indicators.top + indicators.bottom) / 2)).toBeLessThan(2)
  },
}

// Under RTL the button sits at the right, the start of the controls row.
export const AutoplayRightToLeft: Story = {
  name: 'Autoplay right to left',
  args: { autoplay: tick },
  render: args => <Slant dir="rtl"><Carousel {...args}>{slides()}</Carousel></Slant>,
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector('.sl-carousel') as HTMLElement
    const button = rotationIn(canvasElement)?.getBoundingClientRect(), track = trackIn(canvasElement).getBoundingClientRect()
    const indicators = root.querySelector('.sl-carousel-indicators')?.getBoundingClientRect()
    if (!button || !indicators) throw new Error('Missing a part')
    await expect(Math.abs(button.right - track.right)).toBeLessThan(1)
    await expect(button.left).toBeGreaterThanOrEqual(indicators.right)
  },
}

// Makes (prefers-reduced-motion: reduce) match for the story; the returned
// cleanup puts the real matchMedia back.
function reduceMotion() {
  const original = window.matchMedia
  window.matchMedia = (query: string) => query.includes('prefers-reduced-motion: reduce')
    ? {
      matches: true, media: query, onchange: null, dispatchEvent: () => false,
      addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined,
    } as MediaQueryList
    : original.call(window, query)
  return () => { window.matchMedia = original }
}

// Under reduced motion an uncontrolled carousel starts stopped, without
// calling onPlayingChange, until the reader presses play; then it rotates
// (each move a jump). A controlled `playing` true rotates as asked.
const reducedPlaying = fn()
export const AutoplayReducedMotion: Story = {
  name: 'Autoplay under reduced motion',
  beforeEach: reduceMotion,
  render: args => <Stack gap={10}>
    <Carousel {...args} label="Uncontrolled" autoplay={tick} onPlayingChange={reducedPlaying}>{slides()}</Carousel>
    <Carousel label="Controlled" autoplay={tick} playing>{slides()}</Carousel>
  </Stack>,
  play: async ({ canvasElement, args }) => {
    reducedPlaying.mockClear()
    const [uncontrolled, controlled] = Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-carousel'))
    const rotation = rotationIn(uncontrolled)
    if (!rotation) throw new Error('No play/pause button')
    await waitFor(() => expect(rotation).toHaveAccessibleName('Start automatic slide show'))
    await expect(trackIn(uncontrolled)).toHaveAttribute('aria-live', 'polite')
    await waitFor(() => expect(trackIn(controlled)).toHaveAttribute('aria-live', 'off'))
    await waitFor(() => expect(current(controlled)).toEqual(['Slide 2']), { timeout: tick + 2000 })
    await holds(args.onValueChange as ReturnType<typeof fn>)
    await expect(reducedPlaying).not.toHaveBeenCalled()

    await realClick(rotation)
    await expect(reducedPlaying).toHaveBeenLastCalledWith(true)
    await expect(rotation).toHaveAccessibleName('Stop automatic slide show')
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith(1), { timeout: tick + 2000 })
    await realClick(rotation)
    await expect(reducedPlaying).toHaveBeenLastCalledWith(false)
    await expect(rotation).toHaveAccessibleName('Start automatic slide show')
  },
}

// Controlled: `playing` alone decides. A press asks through onPlayingChange;
// a parent can start it from outside, or keep it stopped. A controlled value
// the parent holds still is asked for again each interval.
const playingChange = fn()
const heldChange = fn()
function ControlledPlaying() {
  const [playing, setPlaying] = useState(false)
  return <Stack gap={10}>
    <Carousel label="Release highlights" autoplay={tick} playing={playing}
      onPlayingChange={next => { playingChange(next); setPlaying(next) }}>{slides()}</Carousel>
    <Button onClick={() => setPlaying(true)}>Play from outside</Button>
    <Carousel label="Stopped" autoplay={tick} playing={false} onPlayingChange={playingChange}>{slides()}</Carousel>
    <Carousel label="Held" autoplay={tick} value={0} onValueChange={heldChange}>{slides()}</Carousel>
  </Stack>
}
export const ControlledPlay: Story = {
  name: 'Autoplay controlled',
  render: () => <ControlledPlaying />,
  play: async ({ canvasElement }) => {
    playingChange.mockClear()
    heldChange.mockClear()
    const canvas = within(canvasElement)
    const [highlights, stopped, held] = Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-carousel'))
    const rotation = rotationIn(highlights)
    if (!rotation) throw new Error('No play/pause button')
    await expect(rotation).toHaveAccessibleName('Start automatic slide show')
    await expect(trackIn(highlights)).toHaveAttribute('aria-live', 'polite')

    await realClick(canvas.getByRole('button', { name: 'Play from outside' }))
    await expect(rotation).toHaveAccessibleName('Stop automatic slide show')
    await waitFor(() => expect(current(highlights)).toEqual(['Slide 2']), { timeout: tick + 2000 })
    await expect(playingChange).not.toHaveBeenCalled()
    await realClick(rotation)
    await expect(playingChange).toHaveBeenLastCalledWith(false)
    await expect(rotation).toHaveAccessibleName('Start automatic slide show')

    const refused = rotationIn(stopped)
    if (!refused) throw new Error('No play/pause button')
    await realClick(refused)
    await expect(playingChange).toHaveBeenLastCalledWith(true)
    await expect(refused).toHaveAccessibleName('Start automatic slide show')
    await expect(trackIn(stopped)).toHaveAttribute('aria-live', 'polite')
    await expect(current(stopped)).toEqual(['Slide 1'])

    // Held at 0, it has asked for 1 every interval since it mounted, and goes on asking.
    const asked = heldChange.mock.calls.length
    await waitFor(() => expect(heldChange.mock.calls.length).toBeGreaterThanOrEqual(asked + 2), { timeout: tick * 2 + 2000 })
    await expect(heldChange.mock.calls.every(([index]) => index === 1)).toBe(true)
    await expect(current(held)).toEqual(['Slide 1'])
  },
}

// A move the reader makes (here, their own scroll) starts the wait over, so
// the slide they brought up gets a whole interval. Each reported move is
// recorded with when it came.
const moves: { index: number; at: number }[] = []
export const AutoplayRestarts: Story = {
  name: 'Autoplay restarts after a move',
  render: args => <Carousel {...args} autoplay={800} onValueChange={index => { moves.push({ index, at: performance.now() }) }}>{slides()}</Carousel>,
  play: async ({ canvasElement }) => {
    moves.length = 0
    const track = trackIn(canvasElement)
    await waitFor(() => expect(track).toHaveAttribute('aria-live', 'off'))
    // Halfway through the first wait, the reader scrolls to the third slide.
    await wait(400)
    track.scrollLeft = slidesIn(canvasElement)[2].offsetLeft
    await waitFor(() => expect(moves.map(move => move.index)).toEqual([2]))
    await waitFor(() => expect(moves.map(move => move.index)).toEqual([2, 3]), { timeout: 3000 })
    await expect(moves[1].at - moves[0].at).toBeGreaterThan(700)
  },
}

// No timer outlives the carousel: once it's gone, nothing more is reported.
const removedChange = fn()
function Removable() {
  const [shown, setShown] = useState(true)
  return <Stack gap={10}>
    {shown && <Carousel label="Release highlights" autoplay={tick} onValueChange={removedChange}>{slides()}</Carousel>}
    <Button onClick={() => setShown(false)}>Remove</Button>
  </Stack>
}
export const AutoplayUnmount: Story = {
  name: 'Autoplay stops on unmount',
  render: () => <Removable />,
  play: async ({ canvasElement }) => {
    removedChange.mockClear()
    await waitFor(() => expect(removedChange).toHaveBeenCalledTimes(1), { timeout: tick + 2000 })
    await realClick(within(canvasElement).getByRole('button', { name: 'Remove' }))
    await expect(canvasElement.querySelector('.sl-carousel')).toBeNull()
    const calls = removedChange.mock.calls.length
    await wait(tick * 3)
    await expect(removedChange).toHaveBeenCalledTimes(calls)
  },
}

export const DocsDemo = docsDemo('carousel')
