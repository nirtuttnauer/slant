import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, RangeMeter, Slant } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Data/RangeMeter',
  component: RangeMeter,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Average session', value: 62, min: 0, max: 100, tone: 'accent' },
} satisfies Meta<typeof RangeMeter>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Formatted: Story = { args: { label: 'Response time', value: 240, max: 600, format: value => `${value} ms`, tone: 'success', ticks: 31 } }

const ticks = (meter: HTMLElement) => Array.from(meter.querySelectorAll<HTMLElement>('.sl-range-meter-tick'))
const lit = (meter: HTMLElement) => meter.querySelectorAll('.sl-range-meter-tick[data-lit]').length
const heights = (meter: HTMLElement) => ticks(meter).map(tick => Number.parseFloat(tick.style.height))
const readout = (meter: HTMLElement) => meter.querySelector<HTMLElement>('.sl-range-meter-value')
const centre = (element: Element) => { const box = element.getBoundingClientRect(); return box.left + box.width / 2 }

// The colour a token resolves to inside `element`, as computed CSS.
function token(element: HTMLElement, name: string) {
  const probe = document.createElement('span')
  probe.style.color = `var(${name})`
  element.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

// aria-valuenow is clamped to the scale, and so is the drawing; the readout
// and aria-valuetext say the value as given. A value that is not a number
// reads as `min`.
export const Clamps: Story = {
  render: () => <>
    <RangeMeter label="Over" value={140} />
    <RangeMeter label="Under" value={-20} />
    <RangeMeter label="Inside" value={30} min={10} max={50} />
    <RangeMeter label="Unknown" value={Number.NaN} min={5} />
  </>,
  play: async ({ canvasElement }) => {
    const meter = (name: string) => within(canvasElement).getByRole('meter', { name })
    await expect(meter('Over')).toHaveAttribute('aria-valuenow', '100')
    await expect(meter('Over')).toHaveAttribute('aria-valuemin', '0')
    await expect(meter('Over')).toHaveAttribute('aria-valuemax', '100')
    await expect(meter('Over')).toHaveAttribute('aria-valuetext', '140')
    await expect(readout(meter('Over'))).toHaveTextContent('140')
    await expect(lit(meter('Over'))).toBe(41)
    await expect(meter('Under')).toHaveAttribute('aria-valuenow', '0')
    await expect(meter('Under')).toHaveAttribute('aria-valuetext', '-20')
    // At the start of the scale only the first tick, the one at the reading, is lit.
    await expect(lit(meter('Under'))).toBe(1)
    await expect(meter('Inside')).toHaveAttribute('aria-valuenow', '30')
    await expect(meter('Inside')).toHaveAttribute('aria-valuemin', '10')
    await expect(meter('Inside')).toHaveAttribute('aria-valuemax', '50')
    await expect(lit(meter('Inside'))).toBe(21)
    await expect(meter('Unknown')).toHaveAttribute('aria-valuenow', '5')
    await expect(meter('Unknown')).toHaveAttribute('aria-valuetext', '5')
  },
}

// `format` writes the readout and aria-valuetext; the readout is hidden from
// assistive technology (the meter carries the value), and `hideValue` leaves
// it out while the meter still reports the value.
export const ReadoutAndFormat: Story = {
  name: 'Readout and format',
  render: () => <>
    <RangeMeter label="Latency" value={240} max={600} format={value => `${value} ms`} />
    <RangeMeter label="Disk" value={71} hideValue />
  </>,
  play: async ({ canvasElement }) => {
    const latency = within(canvasElement).getByRole('meter', { name: 'Latency' })
    await expect(latency).toHaveAttribute('aria-valuetext', '240 ms')
    await expect(latency).toHaveAttribute('aria-valuenow', '240')
    await expect(readout(latency)).toHaveTextContent('240 ms')
    await expect(readout(latency)?.closest('[aria-hidden="true"]')).not.toBeNull()
    await expect(latency.querySelector('.sl-range-meter-ruler')).toHaveAttribute('aria-hidden', 'true')
    const disk = within(canvasElement).getByRole('meter', { name: 'Disk' })
    await expect(readout(disk)).toBeNull()
    await expect(disk.querySelector('.sl-range-meter-head')).toBeNull()
    await expect(disk).toHaveAttribute('aria-valuenow', '71')
    await expect(disk).toHaveAttribute('aria-valuetext', '71')
  },
}

// 41 ticks by default; `ticks` sets the count, never fewer than two.
export const TickCount: Story = {
  name: 'Tick count',
  render: () => <>
    <RangeMeter label="Default" value={50} />
    <RangeMeter label="Eleven" value={50} ticks={11} />
    <RangeMeter label="One" value={50} ticks={1} />
  </>,
  play: async ({ canvasElement }) => {
    const meter = (name: string) => within(canvasElement).getByRole('meter', { name })
    await expect(ticks(meter('Default'))).toHaveLength(41)
    await expect(ticks(meter('Eleven'))).toHaveLength(11)
    await expect(lit(meter('Eleven'))).toBe(6)
    await expect(ticks(meter('One'))).toHaveLength(2)
  },
}

// The heights rise in a hump whose peak is the tick nearest the value, and
// fall away from it on both sides; the ends of the scale peak at the ends.
export const PeakAtTheValue: Story = {
  name: 'Peak at the value',
  render: () => <>
    <RangeMeter label="Middle" value={62} />
    <RangeMeter label="Start" value={0} />
    <RangeMeter label="End" value={100} />
  </>,
  play: async ({ canvasElement }) => {
    const meter = (name: string) => within(canvasElement).getByRole('meter', { name })
    const peakOf = (name: string) => { const all = heights(meter(name)); return all.indexOf(Math.max(...all)) }
    const middle = heights(meter('Middle'))
    // 62 of 100 is 24.8 tick spaces along 40, so tick 25 is the nearest.
    await expect(peakOf('Middle')).toBe(25)
    await expect(middle[25]).toBeGreaterThan(95)
    await expect(Math.min(...middle)).toBeGreaterThan(20)
    for (let index = 25; index < middle.length - 1; index++) await expect(middle[index + 1]).toBeLessThanOrEqual(middle[index])
    for (let index = 25; index > 0; index--) await expect(middle[index - 1]).toBeLessThanOrEqual(middle[index])
    await expect(peakOf('Start')).toBe(0)
    await expect(peakOf('End')).toBe(40)
    // Every tick leans with the slanted pixel.
    await expect(getComputedStyle(ticks(meter('Middle'))[0]).transform).not.toBe('none')
  },
}

function Nudged() {
  const [value, setValue] = useState(20)
  return <>
    <RangeMeter label="Load" value={value} />
    <Button onClick={() => setValue(80)}>Raise</Button>
  </>
}

// A new value moves the peak, the lit ticks and the readout, easing over the
// slow duration.
export const ValueChange: Story = {
  name: 'Value change',
  render: () => <Nudged />,
  play: async ({ canvasElement }) => {
    const meter = within(canvasElement).getByRole('meter', { name: 'Load' })
    const peak = () => { const all = heights(meter); return all.indexOf(Math.max(...all)) }
    await expect(peak()).toBe(8)
    await expect(lit(meter)).toBe(9)
    await expect(getComputedStyle(ticks(meter)[0]).transitionDuration).toMatch(/0\.3s/)
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Raise' }))
    await expect(meter).toHaveAttribute('aria-valuenow', '80')
    await expect(readout(meter)).toHaveTextContent('80')
    await expect(peak()).toBe(32)
    await expect(lit(meter)).toBe(33)
  },
}

// The tone colours the lit ticks; the rest keep the strong line colour.
export const Tones: Story = {
  render: () => <>
    <RangeMeter label="Accent" value={50} />
    <RangeMeter label="Success" value={50} tone="success" />
    <RangeMeter label="Danger" value={50} tone="danger" />
  </>,
  play: async ({ canvasElement }) => {
    const meter = (name: string) => within(canvasElement).getByRole('meter', { name })
    for (const [name, tone] of [['Accent', 'accent'], ['Success', 'success'], ['Danger', 'danger']] as const) {
      const root = meter(name)
      await expect(root).toHaveAttribute('data-tone', tone)
      await expect(getComputedStyle(ticks(root)[0]).backgroundColor).toBe(token(root, `--sl-${tone}`))
      await expect(getComputedStyle(ticks(root)[40]).backgroundColor).toBe(token(root, '--sl-line-strong'))
    }
  },
}

// The ticks run along the inline axis: under RTL the scale starts on the
// right, so the lit ticks and the readout for a low value sit there. The
// readout never leaves the meter, at either end.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <>
    <RangeMeter label="Left to right" value={10} />
    <RangeMeter label="Full" value={100} />
    <Slant dir="rtl"><RangeMeter label="Right to left" value={10} /></Slant>
  </>,
  play: async ({ canvasElement }) => {
    const meter = (name: string) => within(canvasElement).getByRole('meter', { name })
    const ltr = meter('Left to right'), rtl = meter('Right to left')
    await expect(centre(ticks(ltr)[0])).toBeLessThan(centre(ticks(ltr)[40]))
    await expect(centre(readout(ltr) as HTMLElement)).toBeLessThan(centre(ltr))
    await expect(centre(ticks(rtl)[0])).toBeGreaterThan(centre(ticks(rtl)[40]))
    await expect(centre(readout(rtl) as HTMLElement)).toBeGreaterThan(centre(rtl))
    await expect(lit(rtl)).toBe(5)
    const full = meter('Full')
    await expect((readout(full) as HTMLElement).getBoundingClientRect().right).toBeLessThanOrEqual(full.getBoundingClientRect().right + 0.5)
  },
}

// The ref reaches the root, the meter; className, style and other attributes
// land on it.
const meterRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <RangeMeter {...args} ref={meterRef} className="session-meter" style={{ maxWidth: 320 }} data-testid="session" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('meter', { name: 'Average session' })
    await expect(meterRef.current).toBe(root)
    await expect(root).toHaveClass('sl-range-meter', 'session-meter')
    await expect(root).toHaveAttribute('data-testid', 'session')
    await expect(root.style.maxWidth).toBe('320px')
    await expect(root.style.getPropertyValue('--sl-range-meter-at')).toBe('0.62')
  },
}

export const DocsDemo = docsDemo('range-meter')
