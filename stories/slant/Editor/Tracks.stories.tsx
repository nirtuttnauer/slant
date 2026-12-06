import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Slant, Tracks, type TracksTrack } from '@tutn/slant'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// A minute of edit: clips given out of order (they're laid out by start), a
// clip named by `text` because its label is an element, and a disabled clip.
const tracks: TracksTrack[] = [
  { id: 'video', label: 'Video', tone: 'accent', clips: [
    { id: 'outro', start: 40, end: 60, label: 'Outro' },
    { id: 'intro', start: 0, end: 8, label: 'Intro' },
    { id: 'demo', start: 8, end: 40, label: 'Demo' },
  ] },
  { id: 'voice', label: 'Voice', tone: 'success', clips: [
    { id: 'take-1', start: 2, end: 20, label: <em>Take 1</em>, text: 'Take 1' },
    { id: 'take-2', start: 22, end: 38, label: 'Take 2', disabled: true },
    { id: 'take-3', start: 41, end: 58, label: 'Take 3' },
  ] },
  { id: 'music', label: 'Music', tone: 'warning', clips: [{ id: 'theme', start: 0, end: 60, label: 'Theme' }] },
]

// Every clip's accessible name, in DOM order: track by track, by start time.
const clipNames = [
  'Intro, 0:00 to 0:08', 'Demo, 0:08 to 0:40', 'Outro, 0:40 to 1:00',
  'Take 1, 0:02 to 0:20', 'Take 2, 0:22 to 0:38', 'Take 3, 0:41 to 0:58',
  'Theme, 0:00 to 1:00',
]

const meta = {
  title: 'Slant/Editor/Tracks',
  component: Tracks,
  tags: ['slant'],
  ...slantStory,
  args: {
    tracks,
    duration: 60,
    onValueChange: fn(),
    onSelectedClipChange: fn(),
  },
} satisfies Meta<typeof Tracks>
export default meta
type Story = StoryObj<typeof meta>

const playheadIn = (element: HTMLElement, name = 'Playhead') => within(element).getByRole('slider', { name })
const now = (playhead: HTMLElement) => Number(playhead.getAttribute('aria-valuenow'))
const clipsIn = (element: HTMLElement) => within(element).getAllByRole('button')
const clip = (element: HTMLElement, name: string) => within(element).getByRole('button', { name })
const tabStops = (element: HTMLElement) => clipsIn(element).filter(button => button.tabIndex === 0)
const rulerIn = (element: HTMLElement) => element.querySelector('.sl-tracks-ruler') as HTMLElement
const scaleIn = (element: HTMLElement) => element.querySelector('.sl-tracks-scale') as HTMLElement
const tickLabels = (element: HTMLElement) => Array.from(element.querySelectorAll('.sl-tracks-tick-label'), label => label.textContent)

export const Playground: Story = {}

// The playhead is a slider from 0 to the duration. Right and Up step on, Left
// and Down step back, by `step` (1), and it stops at 0.
export const PlayheadArrows: Story = {
  name: 'Playhead arrows',
  play: async ({ canvasElement, args }) => {
    const playhead = playheadIn(canvasElement)
    await expect(playhead).toHaveAttribute('tabindex', '0')
    await expect(playhead).toHaveAttribute('aria-valuemin', '0')
    await expect(playhead).toHaveAttribute('aria-valuemax', '60')
    await expect(playhead).toHaveAttribute('aria-valuenow', '0')
    await expect(playhead).toHaveAttribute('aria-valuetext', '0:00 of 1:00')
    playhead.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '1')
    await expect(playhead).toHaveAttribute('aria-valuetext', '0:01 of 1:00')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1)
    await userEvent.keyboard('{ArrowUp}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '2')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '1')
    await userEvent.keyboard('{ArrowDown}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '0')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(0)
    // Clamped at 0: no change, so no call.
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '0')
    await expect(args.onValueChange).toHaveBeenCalledTimes(4)
  },
}

// Shift with an arrow, PageUp and PageDown move by largeStep (duration / 10:
// 6s here); Home and End jump to the ends, and the playhead stops at both.
export const PlayheadLargeSteps: Story = {
  name: 'Playhead large steps, Home and End',
  play: async ({ canvasElement, args }) => {
    const playhead = playheadIn(canvasElement)
    playhead.focus()
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '6')
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '12')
    await userEvent.keyboard('{PageUp}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '18')
    await expect(playhead).toHaveAttribute('aria-valuetext', '0:18 of 1:00')
    await userEvent.keyboard('{PageDown}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '12')
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '6')
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '0')
    await userEvent.keyboard('{PageDown}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '0')
    await userEvent.keyboard('{End}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '60')
    await expect(playhead).toHaveAttribute('aria-valuetext', '1:00 of 1:00')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(60)
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{PageUp}')
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '60')
    await userEvent.keyboard('{Home}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '0')
    // 6, 12, 18, 12, 6, 0, 60, 0: the clamped presses changed nothing.
    await expect(args.onValueChange).toHaveBeenCalledTimes(8)
  },
}

// `step`, `largeStep` and `format` are the caller's: half-second steps,
// 15-second jumps, and value text in that format.
export const CustomSteps: Story = {
  name: 'Custom steps and format',
  args: { defaultValue: 10, step: 0.5, largeStep: 15, format: time => `${time.toFixed(1)}s` },
  play: async ({ canvasElement, args }) => {
    const playhead = playheadIn(canvasElement)
    await expect(playhead).toHaveAttribute('aria-valuetext', '10.0s of 60.0s')
    await expect(clip(canvasElement, 'Intro, 0.0s to 8.0s')).toBeInTheDocument()
    playhead.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '10.5')
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '25.5')
    await expect(playhead).toHaveAttribute('aria-valuetext', '25.5s of 60.0s')
    await userEvent.keyboard('{PageDown}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '10.5')
    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '9.5')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(9.5)
  },
}

// Pressing on the ruler moves the playhead there and focuses it; dragging
// scrubs, clamped to the ends, until the pointer is released. A press on the
// handle itself does the same; other buttons don't.
export const PointerScrub: Story = {
  name: 'Pointer scrubbing',
  play: async ({ canvasElement, args }) => {
    const playhead = playheadIn(canvasElement)
    const ruler = rulerIn(canvasElement)
    const rect = scaleIn(canvasElement).getBoundingClientRect()
    const x = (fraction: number) => rect.left + rect.width * fraction
    const y = rect.top + rect.height / 2
    await fireEvent.pointerDown(ruler, { clientX: x(0.25), clientY: y, pointerId: 1, button: 0 })
    await expect(now(playhead)).toBeCloseTo(15, 0)
    await expect(playhead).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await fireEvent.pointerMove(ruler, { clientX: x(0.5), clientY: y, pointerId: 1 })
    await expect(now(playhead)).toBeCloseTo(30, 0)
    // The handle and its line sit at the time.
    const handle = playhead.getBoundingClientRect()
    await expect(Math.abs(handle.left + handle.width / 2 - x(0.5))).toBeLessThan(2)
    const line = (canvasElement.querySelector('.sl-tracks-line') as HTMLElement).getBoundingClientRect()
    await expect(Math.abs(line.left + line.width / 2 - x(0.5))).toBeLessThan(2)
    await fireEvent.pointerMove(ruler, { clientX: rect.right + 200, clientY: y, pointerId: 1 })
    await expect(playhead).toHaveAttribute('aria-valuenow', '60')
    await fireEvent.pointerUp(ruler, { clientX: rect.right + 200, clientY: y, pointerId: 1 })
    // Released: moving no longer scrubs.
    await fireEvent.pointerMove(ruler, { clientX: x(0.1), clientY: y, pointerId: 1 })
    await expect(playhead).toHaveAttribute('aria-valuenow', '60')
    // A press on the handle, dragged past the start, clamps to 0.
    await fireEvent.pointerDown(playhead, { clientX: x(1), clientY: y, pointerId: 2, button: 0 })
    await fireEvent.pointerMove(ruler, { clientX: rect.left - 200, clientY: y, pointerId: 2 })
    await expect(playhead).toHaveAttribute('aria-valuenow', '0')
    await fireEvent.pointerCancel(ruler, { pointerId: 2 })
    await fireEvent.pointerMove(ruler, { clientX: x(0.5), clientY: y, pointerId: 2 })
    await expect(playhead).toHaveAttribute('aria-valuenow', '0')
    // A secondary button doesn't move it.
    await fireEvent.pointerDown(ruler, { clientX: x(0.75), clientY: y, pointerId: 3, button: 2 })
    await expect(playhead).toHaveAttribute('aria-valuenow', '0')
  },
}

// Right to left: the timeline mirrors (0 on the right), Left steps the
// playhead on and Right steps it back, Up and Down keep their meaning, the
// ruler measures from the right, and the clips' arrows swap too.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { defaultValue: 30 },
  render: args => <Slant dir="rtl"><Tracks {...args} /></Slant>,
  play: async ({ canvasElement, args }) => {
    const playhead = playheadIn(canvasElement)
    await expect(clip(canvasElement, clipNames[0]).getBoundingClientRect().left)
      .toBeGreaterThan(clip(canvasElement, clipNames[2]).getBoundingClientRect().left)
    playhead.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '29')
    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '31')
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '25')
    await userEvent.keyboard('{ArrowUp}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '26')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(26)
    // A quarter in from the right edge is a quarter of the way through.
    const rect = scaleIn(canvasElement).getBoundingClientRect()
    await fireEvent.pointerDown(rulerIn(canvasElement), { clientX: rect.right - rect.width * 0.25, clientY: rect.top, pointerId: 1, button: 0 })
    await expect(now(playhead)).toBeCloseTo(15, 0)
    await fireEvent.pointerUp(rulerIn(canvasElement), { pointerId: 1 })
    clip(canvasElement, clipNames[0]).focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(clip(canvasElement, clipNames[1])).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(clip(canvasElement, clipNames[0])).toHaveFocus()
  },
}

// Each clip is a button named "name, start to end" (messages.clipSpan), in a
// group per track named by its label, sorted by start time and placed at
// start / duration across its lane.
export const ClipNamesAndLayout: Story = {
  name: 'Clip names and layout',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('group', { name: 'Tracks' })).toBeInTheDocument()
    await expect(clipsIn(canvasElement).map(button => button.getAttribute('aria-label'))).toEqual(clipNames)
    const video = canvas.getByRole('group', { name: 'Video' })
    await expect(within(video).getAllByRole('button').map(button => button.getAttribute('aria-label'))).toEqual(clipNames.slice(0, 3))
    await expect(within(canvas.getByRole('group', { name: 'Voice' })).getAllByRole('button')).toHaveLength(3)
    await expect(within(canvas.getByRole('group', { name: 'Music' })).getByRole('button', { name: clipNames[6] })).toBeInTheDocument()
    // The clip named by `text` still shows its element label.
    await expect(clip(canvasElement, clipNames[3]).querySelector('em')).toHaveTextContent('Take 1')
    // Placement: Intro at the start, Demo after it, Theme across the whole lane.
    const scale = scaleIn(canvasElement).getBoundingClientRect()
    const intro = clip(canvasElement, clipNames[0]).getBoundingClientRect()
    const demo = clip(canvasElement, clipNames[1]).getBoundingClientRect()
    const theme = clip(canvasElement, clipNames[6]).getBoundingClientRect()
    await expect(Math.abs(intro.left - scale.left)).toBeLessThan(1.5)
    await expect(Math.abs(demo.left - (scale.left + scale.width * 8 / 60))).toBeLessThan(1.5)
    await expect(Math.abs(theme.width - scale.width)).toBeLessThan(1.5)
    await expect(clip(canvasElement, clipNames[4])).toBeDisabled()
  },
}

// One tab stop for all the clips: the first enabled one while none is
// selected. The arrows walk them in order across tracks (all four arrows),
// skip the disabled clip, wrap, and Home and End jump; the tab stop follows
// focus while it moves. Walking doesn't select.
export const ClipArrows: Story = {
  name: 'Clip arrows',
  play: async ({ canvasElement, args }) => {
    const named = (index: number) => clip(canvasElement, clipNames[index])
    await expect(tabStops(canvasElement)).toEqual([named(0)])
    named(0).focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(named(1)).toHaveFocus()
    await expect(tabStops(canvasElement)).toEqual([named(1)])
    await userEvent.keyboard('{ArrowDown}')
    await expect(named(2)).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(named(3)).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(named(5)).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(named(3)).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(named(2)).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(named(6)).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(named(0)).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(named(6)).toHaveFocus()
    await userEvent.keyboard('{Home}')
    await expect(named(0)).toHaveFocus()
    await expect(tabStops(canvasElement)).toEqual([named(0)])
    await expect(args.onSelectedClipChange).not.toHaveBeenCalled()
    for (const button of clipsIn(canvasElement)) await expect(button).toHaveAttribute('aria-pressed', 'false')
  },
}

// A click, Enter or Space selects a clip: aria-pressed moves to it and it
// becomes the tab stop. Selecting it again keeps it (no second call); a
// disabled clip can't be selected. Once focus leaves the clips, the tab stop
// is the selected clip again.
export const SelectClips: Story = {
  name: 'Select clips',
  play: async ({ canvasElement, args }) => {
    const named = (index: number) => clip(canvasElement, clipNames[index])
    await userEvent.click(named(1))
    await expect(named(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(args.onSelectedClipChange).toHaveBeenLastCalledWith('demo')
    await expect(clipsIn(canvasElement).filter(button => button.getAttribute('aria-pressed') === 'true')).toEqual([named(1)])
    await expect(tabStops(canvasElement)).toEqual([named(1)])
    await userEvent.keyboard('{ArrowRight}')
    await expect(named(2)).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await expect(named(2)).toHaveAttribute('aria-pressed', 'true')
    await expect(named(1)).toHaveAttribute('aria-pressed', 'false')
    await expect(args.onSelectedClipChange).toHaveBeenLastCalledWith('outro')
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard(' ')
    await expect(named(3)).toHaveAttribute('aria-pressed', 'true')
    await expect(args.onSelectedClipChange).toHaveBeenLastCalledWith('take-1')
    // Again, by key and by click: still selected, no new call.
    await userEvent.keyboard(' ')
    await userEvent.keyboard('{Enter}')
    await userEvent.click(named(3))
    await expect(named(3)).toHaveAttribute('aria-pressed', 'true')
    await expect(args.onSelectedClipChange).toHaveBeenCalledTimes(3)
    // The disabled clip ignores clicks.
    await userEvent.click(named(4))
    await expect(named(4)).toHaveAttribute('aria-pressed', 'false')
    await expect(args.onSelectedClipChange).toHaveBeenCalledTimes(3)
    // Walk on without selecting, then leave: the tab stop returns to the selection.
    named(3).focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(tabStops(canvasElement)).toEqual([named(5)])
    playheadIn(canvasElement).focus()
    await waitFor(() => expect(tabStops(canvasElement)).toEqual([named(3)]))
  },
}

// The ruler: a labelled mark every 10s for a minute (at most ten marks), the
// first of 1, 2, 5, 10, 15, 30, 60… that fits; `ticks` sets the spacing.
// The labels run in time order, and the last sits before its mark.
export const RulerTicks: Story = {
  name: 'Ruler ticks',
  render: args => <>
    <Tracks {...args} label="Minute" />
    <Tracks {...args} label="Quarters" ticks={15} />
    <Tracks {...args} label="Five minutes" duration={300} />
    <Tracks {...args} label="Nine seconds" duration={9} tracks={[]} />
  </>,
  play: async ({ canvasElement }) => {
    const group = (name: string) => within(canvasElement).getByRole('group', { name })
    await expect(tickLabels(group('Minute'))).toEqual(['0:00', '0:10', '0:20', '0:30', '0:40', '0:50', '1:00'])
    await expect(tickLabels(group('Quarters'))).toEqual(['0:00', '0:15', '0:30', '0:45', '1:00'])
    await expect(tickLabels(group('Five minutes'))).toEqual(['0:00', '1:00', '2:00', '3:00', '4:00', '5:00'])
    await expect(tickLabels(group('Nine seconds'))).toHaveLength(10)
    const labels = Array.from(group('Minute').querySelectorAll<HTMLElement>('.sl-tracks-tick-label'))
    const lefts = labels.map(label => label.getBoundingClientRect().left)
    await expect(lefts).toEqual([...lefts].sort((a, b) => a - b))
    await expect(labels.at(-1)).toHaveAttribute('data-end')
    const scale = scaleIn(group('Minute')).getBoundingClientRect()
    await expect(labels.at(-1)?.getBoundingClientRect().right).toBeLessThanOrEqual(scale.right + 0.5)
    // The marks are drawing, hidden from screen readers; the slider says the time.
    await expect(group('Minute').querySelector('.sl-tracks-ticks')).toHaveAttribute('aria-hidden', 'true')
    await expect(playheadIn(group('Five minutes'))).toHaveAttribute('aria-valuetext', '0:00 of 5:00')
  },
}

// In a narrow column the default ruler spaces its marks out, so no two labels
// touch; a `ticks` the caller sets is kept as given.
export const NarrowRuler: Story = {
  name: 'Narrow ruler',
  render: args => <div style={{ inlineSize: 260 }}>
    <Tracks {...args} label="Narrow" />
    <Tracks {...args} label="Narrow, quarters" ticks={15} />
  </div>,
  play: async ({ canvasElement }) => {
    const group = (name: string) => within(canvasElement).getByRole('group', { name })
    await waitFor(() => expect(tickLabels(group('Narrow')).length).toBeLessThan(7))
    const scale = scaleIn(group('Narrow')).getBoundingClientRect()
    await expect(tickLabels(group('Narrow')).length).toBeLessThanOrEqual(Math.floor(scale.width / 48) + 1)
    const rects = Array.from(group('Narrow').querySelectorAll<HTMLElement>('.sl-tracks-tick-label')).map(label => label.getBoundingClientRect())
    for (let index = 1; index < rects.length; index++) await expect(rects[index].left).toBeGreaterThanOrEqual(rects[index - 1].right)
    await expect(tickLabels(group('Narrow, quarters'))).toEqual(['0:00', '0:15', '0:30', '0:45', '1:00'])
  },
}

// Uncontrolled: the timeline keeps its own time and selection, starting from
// defaultValue and defaultSelectedClip (0 and none without them).
export const Uncontrolled: Story = {
  render: args => <>
    <Tracks {...args} label="Edit" defaultValue={20} defaultSelectedClip="demo" />
    <Tracks tracks={tracks} duration={60} label="Fresh" />
  </>,
  play: async ({ canvasElement, args }) => {
    const edit = within(canvasElement).getByRole('group', { name: 'Edit' })
    const playhead = playheadIn(edit)
    await expect(playhead).toHaveAttribute('aria-valuenow', '20')
    await expect(clip(edit, clipNames[1])).toHaveAttribute('aria-pressed', 'true')
    await expect(tabStops(edit)).toEqual([clip(edit, clipNames[1])])
    playhead.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '21')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(21)
    await userEvent.click(clip(edit, clipNames[6]))
    await expect(clip(edit, clipNames[6])).toHaveAttribute('aria-pressed', 'true')
    await expect(clip(edit, clipNames[1])).toHaveAttribute('aria-pressed', 'false')
    await expect(args.onSelectedClipChange).toHaveBeenLastCalledWith('theme')
    const fresh = within(canvasElement).getByRole('group', { name: 'Fresh' })
    await expect(playheadIn(fresh)).toHaveAttribute('aria-valuenow', '0')
    await expect(within(fresh).getAllByRole('button').filter(button => button.getAttribute('aria-pressed') === 'true')).toHaveLength(0)
    await expect(tabStops(fresh)).toEqual([clip(fresh, clipNames[0])])
  },
}

const heard = { time: fn(), clip: fn() }

// The parent holds the time and the selection, and can move both itself.
function Controlled() {
  const [time, setTime] = useState(30)
  const [selected, setSelected] = useState<string | null>('outro')
  return <>
    <Tracks tracks={tracks} duration={60} label="Held" value={time} selectedClip={selected}
      onValueChange={next => { setTime(next); heard.time(next) }} onSelectedClipChange={next => { setSelected(next); heard.clip(next) }} />
    <Button size="sm" onClick={() => { setTime(45); setSelected(null) }}>Jump to 0:45</Button>
  </>
}

// Controlled: changes go through the parent, which can also set them; a
// parent that ignores the callbacks keeps both where they are.
export const ControlledValue: Story = {
  name: 'Controlled',
  render: args => <>
    <Controlled />
    <Tracks {...args} label="Frozen" value={10} selectedClip="intro" />
  </>,
  play: async ({ canvasElement, args }) => {
    heard.time.mockClear()
    heard.clip.mockClear()
    const held = within(canvasElement).getByRole('group', { name: 'Held' })
    const playhead = playheadIn(held)
    await expect(playhead).toHaveAttribute('aria-valuenow', '30')
    await expect(clip(held, clipNames[2])).toHaveAttribute('aria-pressed', 'true')
    playhead.focus()
    await userEvent.keyboard('{PageUp}')
    await expect(playhead).toHaveAttribute('aria-valuenow', '36')
    await expect(heard.time).toHaveBeenLastCalledWith(36)
    await userEvent.click(clip(held, clipNames[0]))
    await expect(clip(held, clipNames[0])).toHaveAttribute('aria-pressed', 'true')
    await expect(heard.clip).toHaveBeenLastCalledWith('intro')
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Jump to 0:45' }))
    await expect(playhead).toHaveAttribute('aria-valuenow', '45')
    await expect(clipsIn(held).filter(button => button.getAttribute('aria-pressed') === 'true')).toHaveLength(0)
    await expect(tabStops(held)).toEqual([clip(held, clipNames[0])])

    const frozen = within(canvasElement).getByRole('group', { name: 'Frozen' })
    const still = playheadIn(frozen)
    still.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(11)
    await expect(still).toHaveAttribute('aria-valuenow', '10')
    await userEvent.keyboard('{ArrowRight}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(11)
    await userEvent.click(clip(frozen, clipNames[1]))
    await expect(args.onSelectedClipChange).toHaveBeenLastCalledWith('demo')
    await expect(clip(frozen, clipNames[0])).toHaveAttribute('aria-pressed', 'true')
    await expect(clip(frozen, clipNames[1])).toHaveAttribute('aria-pressed', 'false')
  },
}

// The names: `label` and `playheadLabel` win; without them the root's
// messages name the group, the playhead, its value text and the clips.
export const Names: Story = {
  render: args => <>
    <Tracks {...args} label="Podcast" playheadLabel="Cursor" />
    <Slant messages={{
      tracks: 'Pistes', playhead: 'Tête de lecture',
      timeOf: (time, total) => `${time} sur ${total}`,
      clipSpan: (name, start, end) => `${name}, de ${start} à ${end}`,
    }}>
      <Tracks {...args} />
    </Slant>
  </>,
  play: async ({ canvasElement }) => {
    const podcast = within(canvasElement).getByRole('group', { name: 'Podcast' })
    await expect(playheadIn(podcast, 'Cursor')).toHaveAttribute('aria-valuetext', '0:00 of 1:00')
    const french = within(canvasElement).getByRole('group', { name: 'Pistes' })
    await expect(playheadIn(french, 'Tête de lecture')).toHaveAttribute('aria-valuetext', '0:00 sur 1:00')
    await expect(clip(french, 'Intro, de 0:00 à 0:08')).toBeInTheDocument()
  },
}

// The ref reaches the root, the named group, and className, style and other
// attributes land on it; `variant` is a data attribute.
const tracksRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Tracks {...args} ref={tracksRef} className="edit-tracks" style={{ maxWidth: 640 }} data-testid="tracks" variant="plain" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('tracks')
    await expect(tracksRef.current).toBe(root)
    await expect(root).toBe(within(canvasElement).getByRole('group', { name: 'Tracks' }))
    await expect(root).toHaveClass('sl-tracks', 'edit-tracks')
    await expect(root).toHaveAttribute('data-variant', 'plain')
    await expect(root.style.maxWidth).toBe('640px')
    await expect(root).toContainElement(playheadIn(canvasElement))
  },
}

export const DocsDemo = docsDemo('tracks')

// The docs demo's Play button runs the playhead on and Pause stops it; under
// reduced motion it moves in whole-second jumps instead of gliding.
export const DemoPlayback: Story = {
  ...(docsDemo('tracks') as Story),
  name: 'Docs demo playback',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const playhead = playheadIn(canvasElement, 'Playhead')
    await expect(playhead).toHaveAttribute('aria-valuenow', '12')
    await userEvent.click(canvas.getByRole('button', { name: 'Play' }))
    await waitFor(() => expect(now(playhead)).toBeGreaterThan(12.1))
    await userEvent.click(canvas.getByRole('button', { name: 'Pause' }))
    const stopped = now(playhead)
    await new Promise(resolve => setTimeout(resolve, 100))
    await expect(now(playhead)).toBe(stopped)

    const matchMedia = window.matchMedia
    // Reduced motion, as the demo reads it when playback starts.
    window.matchMedia = (query: string) => ({ media: query, matches: query.includes('reduce') }) as MediaQueryList
    try {
      await userEvent.click(canvas.getByRole('button', { name: 'Play' }))
      await new Promise(resolve => setTimeout(resolve, 400))
      await expect(now(playhead)).toBe(stopped)
      await waitFor(() => expect(now(playhead)).toBe(Math.floor(stopped) + 1), { timeout: 2000 })
      await userEvent.click(canvas.getByRole('button', { name: 'Pause' }))
    } finally {
      window.matchMedia = matchMedia
    }
  },
}
