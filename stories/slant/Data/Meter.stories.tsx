import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Meter, Slant, Stack, Text, type MeterThreshold } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, waitFor, within } from 'storybook/test'
import { realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Data/Meter',
  component: Meter,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Storage', value: 62, max: 100, variant: 'bar', tone: 'accent' },
} satisfies Meta<typeof Meter>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Pixels: Story = { args: { variant: 'pixels', segments: 20, label: 'Seats used' } }

const fill = (meter: HTMLElement) => (meter.querySelector('.sl-meter-fill') as HTMLElement).style.width
const lit = (meter: HTMLElement) => meter.querySelectorAll('.sl-meter-cell[data-lit]').length

// A value outside 0 to max is clamped, for the fill, the lit pixels and
// aria-valuenow; a value that is not a number reads as empty.
export const Clamps: Story = {
  render: () => <>
    <Meter label="Over" value={140} max={50} />
    <Meter label="Under" value={-20} />
    <Meter label="Inside" value={30} max={120} />
    <Meter label="Unknown" value={Number.NaN} />
    <Meter label="Over, pixels" value={140} variant="pixels" segments={10} />
    <Meter label="Under, pixels" value={-5} variant="pixels" segments={10} />
    <Meter label="Inside, pixels" value={36} variant="pixels" segments={10} />
  </>,
  play: async ({ canvasElement }) => {
    const meter = (name: string) => within(canvasElement).getByRole('meter', { name })
    await expect(fill(meter('Over'))).toBe('100%')
    await expect(meter('Over')).toHaveAttribute('aria-valuenow', '50')
    await expect(meter('Over')).toHaveAttribute('aria-valuemax', '50')
    await expect(fill(meter('Under'))).toBe('0%')
    await expect(meter('Under')).toHaveAttribute('aria-valuenow', '0')
    await expect(fill(meter('Inside'))).toBe('25%')
    await expect(meter('Inside')).toHaveAttribute('aria-valuenow', '30')
    await expect(fill(meter('Unknown'))).toBe('0%')
    await expect(meter('Unknown')).toHaveAttribute('aria-valuenow', '0')
    await expect(lit(meter('Over, pixels'))).toBe(10)
    await expect(meter('Over, pixels')).toHaveAttribute('aria-valuenow', '100')
    await expect(lit(meter('Under, pixels'))).toBe(0)
    await expect(lit(meter('Inside, pixels'))).toBe(4)
  },
}

// The ref reaches the root, and className and other attributes land on it.
const meterRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <Meter {...args} ref={meterRef} className="storage-meter" data-testid="storage" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('meter', { name: 'Storage' })
    await expect(meterRef.current).toBe(root)
    await expect(root).toHaveClass('sl-meter', 'storage-meter')
    await expect(root).toHaveAttribute('data-testid', 'storage')
  },
}

const budget: MeterThreshold[] = [{ value: 80, label: 'Warning' }, { value: 95, label: 'Limit', tone: 'danger' }]
// Where a threshold's hairline sits, as a share of the track from its inline start.
const tickShare = (meter: HTMLElement, index: number, rtl = false) => {
  const track = meter.getBoundingClientRect()
  const tick = meter.querySelectorAll('.sl-meter-threshold')[index].getBoundingClientRect()
  const centre = tick.left + tick.width / 2
  return ((rtl ? track.right - centre : centre - track.left) / track.width) * 100
}

// Thresholds: a hairline across the track at each one's share of max, and
// the meter's description reads them by label, or by percent of max.
export const Thresholds: Story = {
  render: () => <>
    <Meter label="Budget" value={62} thresholds={budget} />
    <Meter label="Quota" value={30} max={200} thresholds={[{ value: 150 }, { value: 100 }]} />
    <Meter label="Seats" value={4} max={10} thresholds={[{ value: 5 }]} aria-describedby="seats-note" />
    <Text id="seats-note" variant="hint">Billing counts seats monthly.</Text>
  </>,
  play: async ({ canvasElement }) => {
    const meter = (name: string) => within(canvasElement).getByRole('meter', { name })
    await expect(meter('Budget').querySelectorAll('.sl-meter-threshold')).toHaveLength(2)
    await expect(tickShare(meter('Budget'), 0)).toBeCloseTo(80, 0)
    await expect(tickShare(meter('Budget'), 1)).toBeCloseTo(95, 0)
    // The ticks stand past the 4px track on both sides.
    await expect(meter('Budget').querySelector('.sl-meter-threshold')?.getBoundingClientRect().height).toBeGreaterThan(meter('Budget').getBoundingClientRect().height)
    await expect(meter('Budget')).toHaveAccessibleDescription('Thresholds at Warning and Limit')
    // Unlabelled, in value order, as a percent of max.
    await expect(meter('Quota')).toHaveAccessibleDescription('Thresholds at 50% and 75%')
    await expect(tickShare(meter('Quota'), 0)).toBeCloseTo(50, 0)
    // Your own aria-describedby is kept, ahead of the thresholds.
    await expect(meter('Seats')).toHaveAccessibleDescription('Billing counts seats monthly. Threshold at 50%')
    // Below every threshold, the fill keeps the meter's own tone.
    await expect(meter('Budget')).toHaveAttribute('data-tone', 'accent')
  },
}

// The fill takes the tone of the highest threshold reached: the default
// warning at 80 (reached when the value equals it), danger at 95.
function Spending() {
  const [spent, setSpent] = useState(70)
  return <Stack gap={10}>
    <Meter label="Budget" value={spent} thresholds={budget} />
    <Button size="sm" onClick={() => setSpent(value => value + 10)}>Spend 10</Button>
  </Stack>
}
export const ToneFollowsThresholds: Story = {
  name: 'Tone follows thresholds',
  render: () => <Spending />,
  play: async ({ canvasElement }) => {
    const meter = within(canvasElement).getByRole('meter', { name: 'Budget' })
    const fill = () => getComputedStyle(meter.querySelector('.sl-meter-fill') as Element).backgroundColor
    const spend = within(canvasElement).getByRole('button', { name: 'Spend 10' })
    await expect(meter).toHaveAttribute('data-tone', 'accent')
    const accent = fill()
    await realClick(spend)
    await waitFor(() => expect(meter).toHaveAttribute('aria-valuenow', '80'))
    await expect(meter).toHaveAttribute('data-tone', 'warning')
    const warning = fill()
    await expect(warning).not.toBe(accent)
    await realClick(spend)
    await waitFor(() => expect(meter).toHaveAttribute('aria-valuenow', '90'))
    await expect(meter).toHaveAttribute('data-tone', 'warning')
    await realClick(spend)
    await waitFor(() => expect(meter).toHaveAttribute('aria-valuenow', '100'))
    await expect(meter).toHaveAttribute('data-tone', 'danger')
    await expect(fill()).not.toBe(warning)
    await expect(meter.querySelectorAll('.sl-meter-threshold[data-reached]')).toHaveLength(2)
  },
}

// Estimated: the fill is hatched, not flat, and the value is read as an
// estimate. valueText says how the value reads, with or without it.
export const Estimated: Story = {
  render: () => <>
    <Meter label="Forecast" value={74} estimated />
    <Meter label="Disk" value={40} max={64} valueText="40 of 64 GB" estimated />
    <Meter label="Disk now" value={40} max={64} valueText="40 of 64 GB" />
    <Meter label="Plain" value={40} />
  </>,
  play: async ({ canvasElement }) => {
    const meter = (name: string) => within(canvasElement).getByRole('meter', { name })
    await expect(meter('Forecast')).toHaveAttribute('aria-valuetext', '74%, estimated')
    await expect(meter('Forecast')).toHaveAttribute('data-estimated')
    await expect(getComputedStyle(meter('Forecast').querySelector('.sl-meter-fill') as Element).backgroundImage).toMatch(/^repeating-linear-gradient/)
    await expect(meter('Disk')).toHaveAttribute('aria-valuetext', '40 of 64 GB, estimated')
    await expect(meter('Disk now')).toHaveAttribute('aria-valuetext', '40 of 64 GB')
    await expect(meter('Disk now')).not.toHaveAttribute('data-estimated')
    await expect(getComputedStyle(meter('Disk now').querySelector('.sl-meter-fill') as Element).backgroundImage).toBe('none')
    await expect(meter('Plain')).not.toHaveAttribute('aria-valuetext')
  },
}

// Pixels with both: the cell that starts at a threshold has its leading edge
// marked (one at the very end marks the last cell's far side), and the lit
// cells are hatched.
export const PixelsThresholdsEstimated: Story = {
  name: 'Pixels, thresholds and estimated',
  render: () => <>
    <Meter label="Seats used" value={86} variant="pixels" segments={20} thresholds={[{ value: 80 }]} estimated />
    <Meter label="Seats at the cap" value={30} variant="pixels" segments={10} thresholds={[{ value: 100, label: 'Cap', tone: 'danger' }]} />
  </>,
  play: async ({ canvasElement }) => {
    const seats = within(canvasElement).getByRole('meter', { name: 'Seats used' })
    const cells = seats.querySelectorAll('.sl-meter-cell')
    await expect(Array.from(cells, cell => cell.hasAttribute('data-threshold-start')).indexOf(true)).toBe(16)
    await expect(seats.querySelectorAll('[data-threshold-start], [data-threshold-end]')).toHaveLength(1)
    await expect(getComputedStyle(cells[16], '::before').content).not.toBe('none')
    await expect(seats.querySelectorAll('.sl-meter-cell[data-lit]')).toHaveLength(17)
    await expect(getComputedStyle(cells[0]).backgroundImage).toMatch(/^repeating-linear-gradient/)
    await expect(getComputedStyle(cells[19]).backgroundImage).toBe('none')
    await expect(seats).toHaveAttribute('data-tone', 'warning')
    await expect(seats).toHaveAttribute('aria-valuetext', '86%, estimated')
    await expect(seats).toHaveAccessibleDescription('Threshold at 80%')
    const cap = within(canvasElement).getByRole('meter', { name: 'Seats at the cap' })
    await expect(cap.querySelectorAll('.sl-meter-cell')[9]).toHaveAttribute('data-threshold-end')
    await expect(cap).toHaveAttribute('data-tone', 'accent')
    await expect(cap).toHaveAccessibleDescription('Threshold at Cap')
  },
}

// Under RTL the track fills from the right, and the thresholds mirror with it.
export const ThresholdsRightToLeft: Story = {
  name: 'Thresholds, right to left',
  render: () => <Slant dir="rtl"><Meter label="Budget" value={62} thresholds={budget} /></Slant>,
  play: async ({ canvasElement }) => {
    const meter = within(canvasElement).getByRole('meter', { name: 'Budget' })
    await expect(tickShare(meter, 0, true)).toBeCloseTo(80, 0)
    const track = meter.getBoundingClientRect()
    const fill = (meter.querySelector('.sl-meter-fill') as Element).getBoundingClientRect()
    await expect(fill.right).toBeCloseTo(track.right, 0)
  },
}

export const DocsDemo = docsDemo('meter')
