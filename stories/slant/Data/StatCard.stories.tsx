import type { Meta, StoryObj } from '@storybook/react-vite'
import { List, Slant, Sparkline, StatCard } from '@tutn/slant'
import { createRef } from 'react'
import { expect, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Data/StatCard',
  component: StatCard,
  subcomponents: { Sparkline },
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Checkpoints saved', value: '1,284', delta: 12.4, series: [140, 162, 155, 190, 176, 214, 247] },
} satisfies Meta<typeof StatCard>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const LowerIsBetter: Story = { name: 'Lower is better', args: { label: 'Avg. handoff', value: '42s', delta: -18, lowerIsBetter: true } }
export const SparklineAlone: Story = { name: 'Sparkline alone', render: () => <Sparkline series={[3, 5, 4, 8, 7, 9, 12]} width={160} height={40} label="Sessions this week, rising" /> }

// StatCard's ref reaches its root, as a div or an li; Sparkline's reaches the
// svg. className and other attributes land on the same elements.
const cardRef = createRef<HTMLElement>()
const itemRef = createRef<HTMLElement>()
const sparkRef = createRef<SVGSVGElement>()
export const Ref: Story = {
  render: args => <>
    <StatCard {...args} ref={cardRef} className="checkpoints" data-testid="card" />
    <List><StatCard {...args} as="li" ref={itemRef} data-testid="item" /></List>
    <Sparkline ref={sparkRef} series={[3, 5, 4, 8]} label="Sessions, rising" className="sessions-spark" />
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(cardRef.current).toBe(canvas.getByTestId('card'))
    await expect(cardRef.current).toHaveClass('sl-stat', 'checkpoints')
    await expect(cardRef.current?.tagName).toBe('DIV')
    await expect(itemRef.current).toBe(canvas.getByTestId('item'))
    await expect(itemRef.current?.tagName).toBe('LI')
    await expect(sparkRef.current).toBe(canvas.getByRole('img', { name: 'Sessions, rising' }))
    await expect(sparkRef.current).toHaveClass('sl-spark', 'sessions-spark')
  },
}

export const Target: Story = { args: { label: 'Focus hours', value: '26.5 h', delta: 8.2, series: undefined, progress: { value: 26.5, target: 40, format: n => `${n} h` } } }

const fill = (meter: HTMLElement) => meter.querySelector<HTMLElement>('.sl-stat-target-fill') as HTMLElement

// The colour a token resolves to inside `element`, as computed CSS.
function token(element: HTMLElement, name: string) {
  const probe = document.createElement('span')
  probe.style.color = `var(${name})`
  element.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

// `progress` draws a meter under the figure, named by the card's label and
// described by its caption: the percent of the target, rounded.
export const ProgressMeter: Story = {
  name: 'Progress meter',
  render: () => <StatCard label="Focus hours" value="26.5" data-testid="card" progress={{ value: 26.5, target: 40 }} />,
  play: async ({ canvasElement }) => {
    const card = within(canvasElement).getByTestId('card')
    const meter = within(canvasElement).getByRole('meter', { name: 'Focus hours' })
    await expect(meter).toHaveAttribute('aria-valuenow', '26.5')
    await expect(meter).toHaveAttribute('aria-valuemin', '0')
    await expect(meter).toHaveAttribute('aria-valuemax', '40')
    await expect(meter).toHaveAccessibleDescription('66% of 40')
    await expect(within(card).getByText('66% of 40')).toHaveClass('sl-stat-target-caption')
    await expect(fill(meter).style.inlineSize).toBe('66.25%')
    await expect(meter.closest('.sl-stat-target')).not.toHaveAttribute('data-met')
    await expect(getComputedStyle(fill(meter)).backgroundColor).toBe(token(card, '--sl-accent'))
    // The label element carries the id the meter points at.
    await expect(document.getElementById(meter.getAttribute('aria-labelledby') ?? '')).toHaveTextContent('Focus hours')
  },
}

// At or over the target the bar is full, in the success colour; the bar and
// aria-valuenow stop at the target, the caption's percent does not.
export const OverTarget: Story = {
  name: 'Over target',
  render: () => <List>
    <StatCard as="li" label="Reviews" value="52" progress={{ value: 52, target: 40 }} />
    <StatCard as="li" label="Exactly" value="40" progress={{ value: 40, target: 40 }} />
    <StatCard as="li" label="Behind" value="-4" progress={{ value: -4, target: 40 }} />
  </List>,
  play: async ({ canvasElement }) => {
    const meter = (name: string) => within(canvasElement).getByRole('meter', { name })
    const over = meter('Reviews')
    await expect(over).toHaveAttribute('aria-valuenow', '40')
    await expect(over).toHaveAttribute('aria-valuemax', '40')
    await expect(over).toHaveAccessibleDescription('130% of 40')
    await expect(fill(over).style.inlineSize).toBe('100%')
    await expect(over.closest('.sl-stat-target')).toHaveAttribute('data-met')
    await expect(getComputedStyle(fill(over)).backgroundColor).toBe(token(over, '--sl-success'))
    await expect(meter('Exactly').closest('.sl-stat-target')).toHaveAttribute('data-met')
    await expect(meter('Exactly')).toHaveAccessibleDescription('100% of 40')
    await expect(meter('Behind')).toHaveAttribute('aria-valuenow', '0')
    await expect(fill(meter('Behind')).style.inlineSize).toBe('0%')
    await expect(meter('Behind')).toHaveAccessibleDescription('0% of 40')
  },
}

// `format` writes the target in the default caption (toLocaleString by
// default); `caption` replaces it, `false` leaves it out; the root's messages
// translate the default.
export const CustomCaption: Story = {
  name: 'Custom caption and format',
  render: () => <>
    <List>
      <StatCard as="li" label="Checkpoints" value="1,284" progress={{ value: 1284, target: 2000 }} />
      <StatCard as="li" label="Focus" value="26.5 h" progress={{ value: 26.5, target: 40, format: n => `${n} h` }} />
      <StatCard as="li" label="Reviews" value="52" progress={{ value: 52, target: 50, caption: 'Weekly goal met' }} />
      <StatCard as="li" label="Quiet" value="12" progress={{ value: 12, target: 20, caption: false }} />
    </List>
    <Slant messages={{ ofTarget: (percent, target) => `${percent} % sur ${target}` }}>
      <StatCard label="Objectif" value="30" progress={{ value: 30, target: 40 }} />
    </Slant>
  </>,
  play: async ({ canvasElement }) => {
    const meter = (name: string) => within(canvasElement).getByRole('meter', { name })
    await expect(meter('Checkpoints')).toHaveAccessibleDescription('64% of 2,000')
    await expect(meter('Focus')).toHaveAccessibleDescription('66% of 40 h')
    await expect(meter('Reviews')).toHaveAccessibleDescription('Weekly goal met')
    await expect(meter('Quiet')).not.toHaveAttribute('aria-describedby')
    await expect(meter('Quiet').parentElement?.querySelector('.sl-stat-target-caption')).toBeNull()
    await expect(meter('Objectif')).toHaveAccessibleDescription('75 % sur 40')
  },
}

export const DocsDemo = docsDemo('stat-card')
