import { createRef, useState, type RefObject } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Slant, Slider, type SliderProps, type SliderValue } from '@tutn/slant'
import { expect, fireEvent, fn, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// The meta's args are typed for either shape (Slider is generic over its value).
function Controlled(props: SliderProps<SliderValue>) {
  const [value, setValue] = useState(props.value)
  return <Slider {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
}

type Pair = readonly [number, number]
type RangeProps = Omit<SliderProps<Pair>, 'value' | 'defaultValue' | 'onValueChange'> & {
  initial?: Pair
  onValueChange?: (value: Pair) => void
  sliderRef?: RefObject<HTMLInputElement>
}

// A range held by the story, as a controlled caller would hold it.
function Range({ initial = [20, 80], onValueChange, sliderRef, ...props }: RangeProps) {
  const [value, setValue] = useState<Pair>(initial)
  return <Slider {...props} ref={sliderRef} value={value} onValueChange={next => { setValue(next); onValueChange?.(next) }} />
}

// What ArrowRight and ArrowLeft do to a native range input: step it up or down
// by its `step`, then fire `input`. Storybook's userEvent sends untrusted key
// events, which never move a native range input, so the stories do the
// browser's part here.
async function arrow(slider: HTMLInputElement, key: 'ArrowRight' | 'ArrowLeft') {
  if (key === 'ArrowRight') slider.stepUp()
  else slider.stepDown()
  await fireEvent.input(slider)
}

const meta = {
  title: 'Slant/Controls/Slider',
  component: Slider,
  tags: ['slant'],
  ...slantStory,
  args: { value: 40, onValueChange: fn(), label: 'Volume', min: 0, max: 100, step: 5 },
  render: args => <Controlled {...args} />,
} satisfies Meta<typeof Slider>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Formatted: Story = { args: { label: 'Budget', value: 1200, min: 0, max: 5000, step: 100, format: value => `$${value.toLocaleString('en')}` } }

// The label names the range input; the arrows move it by `step`, the callback
// gets a number, and the <output> beside the label shows the value.
export const Steps: Story = {
  play: async ({ canvasElement, args }) => {
    const slider = within(canvasElement).getByRole<HTMLInputElement>('slider', { name: 'Volume' })
    const output = canvasElement.querySelector('output')
    await expect(slider).toHaveAttribute('type', 'range')
    await expect(slider).toHaveAttribute('min', '0')
    await expect(slider).toHaveAttribute('max', '100')
    await expect(slider).toHaveAttribute('step', '5')
    await expect(slider).toHaveValue('40')
    await expect(output).toHaveTextContent('40')
    await expect(output).toHaveAttribute('for', slider.id)
    await arrow(slider, 'ArrowRight')
    await expect(slider).toHaveValue('45')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(45)
    await expect(output).toHaveTextContent('45')
    await arrow(slider, 'ArrowLeft')
    await arrow(slider, 'ArrowLeft')
    await expect(slider).toHaveValue('35')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(35)
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
    await expect(output).toHaveTextContent('35')
  },
}

// `format` shapes the <output> text; the callback still gets the raw number.
export const FormattedSteps: Story = {
  name: 'Formatted steps',
  args: Formatted.args,
  play: async ({ canvasElement, args }) => {
    const slider = within(canvasElement).getByRole<HTMLInputElement>('slider', { name: 'Budget' })
    const output = canvasElement.querySelector('output')
    await expect(output).toHaveTextContent('$1,200')
    await arrow(slider, 'ArrowRight')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(1300)
    await expect(output).toHaveTextContent('$1,300')
  },
}

// With `format`, assistive technology hears the formatted value too, unless
// the caller passes its own aria-valuetext. Without it, none is set.
export const ValueText: Story = {
  name: 'Value text',
  args: Formatted.args,
  render: args => <>
    <Controlled {...args} />
    <Controlled {...args} label="Cap" aria-valuetext="no cap" />
    <Controlled {...args} label="Raw" format={undefined} />
  </>,
  play: async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole<HTMLInputElement>('slider', { name: 'Budget' })
    await expect(slider).toHaveAttribute('aria-valuetext', '$1,200')
    await arrow(slider, 'ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuetext', '$1,300')
    await expect(within(canvasElement).getByRole('slider', { name: 'Cap' })).toHaveAttribute('aria-valuetext', 'no cap')
    await expect(within(canvasElement).getByRole('slider', { name: 'Raw' })).not.toHaveAttribute('aria-valuetext')
  },
}

// Uncontrolled: no `value`, so the slider keeps its own, starting from
// `defaultValue`, or from `min` without one.
export const Uncontrolled: Story = {
  render: args => <>
    <Slider {...args} value={undefined} defaultValue={30} />
    <Slider {...args} value={undefined} label="Gain" min={10} />
  </>,
  play: async ({ canvasElement, args }) => {
    const slider = within(canvasElement).getByRole<HTMLInputElement>('slider', { name: 'Volume' })
    await expect(slider).toHaveValue('30')
    await arrow(slider, 'ArrowRight')
    await expect(slider).toHaveValue('35')
    await expect(canvasElement.querySelector('output')).toHaveTextContent('35')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(35)
    await expect(within(canvasElement).getByRole('slider', { name: 'Gain' })).toHaveValue('10')
  },
}

// Disabled: the native input is disabled and the wrapper says so.
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole<HTMLInputElement>('slider', { name: 'Volume' })
    await expect(slider).toBeDisabled()
    await expect(slider.closest('.sl-slider')).toHaveAttribute('data-disabled')
  },
}

// The ref and every other attribute reach the range input (a `name` submits it
// with a form); className and style go on the wrapper.
const sliderRef = createRef<HTMLInputElement>()
export const Ref: Story = {
  render: args => <form>
    <Slider {...args} ref={sliderRef} name="volume" data-testid="volume" className="mixer" style={{ maxWidth: 320 }} />
  </form>,
  play: async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole<HTMLInputElement>('slider', { name: 'Volume' })
    await expect(sliderRef.current).toBe(slider)
    await expect(slider).toHaveAttribute('data-testid', 'volume')
    await expect(new FormData(canvasElement.querySelector('form') as HTMLFormElement).get('volume')).toBe('40')
    const root = slider.closest('.sl-slider') as HTMLElement
    await expect(root).toHaveClass('mixer')
    await expect(root.style.maxWidth).toBe('320px')
    await expect(slider).not.toHaveClass('mixer')
  },
}

// Under RTL the track fills from the right: the gradient runs the other way.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Controlled {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole('slider', { name: 'Volume' })
    await expect(getComputedStyle(slider).getPropertyValue('--sl-slider-to').trim()).toBe('270deg')
  },
}

// A [low, high] pair makes a range: two range inputs on one track, each named
// for its end, in a group the label names. The readout shows both ends.
export const RangeThumbs: Story = {
  name: 'Range: thumbs',
  render: args => <Range label="Price" step={5} onValueChange={args.onValueChange} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('group', { name: 'Price' })
    const low = canvas.getByRole<HTMLInputElement>('slider', { name: 'Price, minimum' })
    const high = canvas.getByRole<HTMLInputElement>('slider', { name: 'Price, maximum' })
    const output = canvasElement.querySelector('output')
    await expect(within(group).getAllByRole('slider')).toEqual([low, high])
    await expect(low).toHaveValue('20')
    await expect(high).toHaveValue('80')
    await expect(output).toHaveTextContent('20 – 80')
    await expect(output).toHaveAttribute('for', `${low.id} ${high.id}`)
    await arrow(low, 'ArrowRight')
    await expect(args.onValueChange).toHaveBeenLastCalledWith([25, 80])
    await arrow(high, 'ArrowLeft')
    await expect(args.onValueChange).toHaveBeenLastCalledWith([25, 75])
    await expect(low).toHaveValue('25')
    await expect(high).toHaveValue('75')
    await expect(output).toHaveTextContent('25 – 75')
  },
}

// The thumbs can meet but not cross: a step past the other thumb is undone.
export const RangeNoCrossing: Story = {
  name: 'Range: no crossing',
  render: args => <Range label="Price" step={5} initial={[50, 55]} onValueChange={args.onValueChange} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const low = canvas.getByRole<HTMLInputElement>('slider', { name: 'Price, minimum' })
    const high = canvas.getByRole<HTMLInputElement>('slider', { name: 'Price, maximum' })
    await arrow(low, 'ArrowRight')
    await expect(args.onValueChange).toHaveBeenLastCalledWith([55, 55])
    await arrow(low, 'ArrowRight')
    await expect(low).toHaveValue('55')
    await arrow(high, 'ArrowLeft')
    await expect(high).toHaveValue('55')
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await arrow(high, 'ArrowRight')
    await expect(args.onValueChange).toHaveBeenLastCalledWith([55, 60])
  },
}

// minDistance keeps the thumbs that far apart.
export const RangeMinDistance: Story = {
  name: 'Range: minimum distance',
  render: args => <Range label="Hours" step={1} min={0} max={24} initial={[9, 12]} minDistance={2} onValueChange={args.onValueChange} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const low = canvas.getByRole<HTMLInputElement>('slider', { name: 'Hours, minimum' })
    const high = canvas.getByRole<HTMLInputElement>('slider', { name: 'Hours, maximum' })
    await arrow(low, 'ArrowRight')
    await expect(args.onValueChange).toHaveBeenLastCalledWith([10, 12])
    await arrow(low, 'ArrowRight')
    await expect(low).toHaveValue('10')
    await arrow(high, 'ArrowLeft')
    await expect(high).toHaveValue('12')
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
  },
}

// A distance between native steps rounds inward, including on decimal grids.
export const RangeSteppedDistance: Story = {
  name: 'Range: distance between steps',
  render: args => <form>
    <Range label="Lower limit" name="lower" initial={[0, 50]} step={10} minDistance={15} onValueChange={args.onValueChange} />
    <Range label="Upper limit" name="upper" initial={[50, 100]} step={10} minDistance={15} onValueChange={args.onValueChange} />
    <Range label="Decimal limit" name="decimal" initial={[0.3, 0.7]} min={0.1} max={1.1} step={0.1} minDistance={0.25} />
  </form>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const low = canvas.getByRole<HTMLInputElement>('slider', { name: 'Lower limit, minimum' })
    const high = canvas.getByRole<HTMLInputElement>('slider', { name: 'Upper limit, maximum' })
    for (let index = 0; index < 4; index += 1) await arrow(low, 'ArrowRight')
    await expect(low).toHaveValue('30')
    await expect(args.onValueChange).toHaveBeenLastCalledWith([30, 50])
    for (let index = 0; index < 4; index += 1) await arrow(high, 'ArrowLeft')
    await expect(high).toHaveValue('70')
    await expect(args.onValueChange).toHaveBeenLastCalledWith([50, 70])
    const decimalLow = canvas.getByRole<HTMLInputElement>('slider', { name: 'Decimal limit, minimum' })
    const decimalHigh = canvas.getByRole<HTMLInputElement>('slider', { name: 'Decimal limit, maximum' })
    await arrow(decimalLow, 'ArrowRight')
    await arrow(decimalLow, 'ArrowRight')
    await arrow(decimalHigh, 'ArrowLeft')
    await expect(decimalLow).toHaveValue('0.4')
    await expect(decimalHigh).toHaveValue('0.7')
    const data = new FormData(canvasElement.querySelector('form') as HTMLFormElement)
    await expect(data.getAll('lower')).toEqual(['30', '50'])
    await expect(data.getAll('upper')).toEqual(['50', '70'])
    await expect(data.getAll('decimal')).toEqual(['0.4', '0.7'])
    const outputs = canvasElement.querySelectorAll('output')
    await expect(outputs[0]).toHaveTextContent('30 – 50')
    await expect(outputs[1]).toHaveTextContent('50 – 70')
    await expect(outputs[2]).toHaveTextContent('0.4 – 0.7')
  },
}

// `format` shapes the readout and each thumb's aria-valuetext; thumbLabels
// renames the thumbs.
export const RangeFormatted: Story = {
  name: 'Range: formatted',
  render: () => <Range label="Budget" min={0} max={1000} step={50} initial={[200, 800]} format={value => `$${value}`} thumbLabels={['Lowest budget', 'Highest budget']} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const low = canvas.getByRole<HTMLInputElement>('slider', { name: 'Lowest budget' })
    const high = canvas.getByRole<HTMLInputElement>('slider', { name: 'Highest budget' })
    await expect(canvasElement.querySelector('output')).toHaveTextContent('$200 – $800')
    await expect(low).toHaveAttribute('aria-valuetext', '$200')
    await expect(high).toHaveAttribute('aria-valuetext', '$800')
    await arrow(high, 'ArrowRight')
    await expect(high).toHaveAttribute('aria-valuetext', '$850')
    await expect(canvasElement.querySelector('output')).toHaveTextContent('$200 – $850')
  },
}

// Uncontrolled: a pair as defaultValue makes an uncontrolled range.
export const RangeUncontrolled: Story = {
  name: 'Range: uncontrolled',
  render: args => <Slider label="Price" step={5} defaultValue={[10, 90] as const} onValueChange={args.onValueChange} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const low = canvas.getByRole<HTMLInputElement>('slider', { name: 'Price, minimum' })
    await expect(low).toHaveValue('10')
    await arrow(low, 'ArrowRight')
    await expect(low).toHaveValue('15')
    await expect(args.onValueChange).toHaveBeenLastCalledWith([15, 90])
    await expect(canvasElement.querySelector('output')).toHaveTextContent('15 – 90')
  },
}

// `name` and `form` go on both thumbs, so a form submits both ends; the ref and
// the other attributes reach the lower thumb, className and style the wrapper.
const rangeRef = createRef<HTMLInputElement>()
export const RangeForm: Story = {
  name: 'Range: form and ref',
  render: () => <>
    <form id="range-form"><Range label="Price" name="price" sliderRef={rangeRef} data-testid="low" className="filters" style={{ maxWidth: 320 }} /></form>
    <Range label="Outside" name="outside" form="range-form" initial={[1, 2]} />
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const low = canvas.getByRole<HTMLInputElement>('slider', { name: 'Price, minimum' })
    const high = canvas.getByRole<HTMLInputElement>('slider', { name: 'Price, maximum' })
    const data = () => new FormData(canvasElement.querySelector('form') as HTMLFormElement)
    await expect(data().getAll('price')).toEqual(['20', '80'])
    await expect(data().getAll('outside')).toEqual(['1', '2'])
    await arrow(high, 'ArrowLeft')
    await expect(data().getAll('price')).toEqual(['20', '79'])
    await expect(rangeRef.current).toBe(low)
    await expect(low).toHaveAttribute('data-testid', 'low')
    await expect(high).not.toHaveAttribute('data-testid')
    const root = low.closest('.sl-slider') as HTMLElement
    await expect(root).toHaveClass('filters')
    await expect(root.style.maxWidth).toBe('320px')
  },
}

// Disabled reaches both thumbs.
export const RangeDisabled: Story = {
  name: 'Range: disabled',
  render: () => <Range label="Price" disabled />,
  play: async ({ canvasElement }) => {
    for (const thumb of within(canvasElement).getAllByRole('slider')) await expect(thumb).toBeDisabled()
  },
}

// Under RTL the range's fill runs from the right, as the thumbs do.
export const RangeRightToLeft: Story = {
  name: 'Range: right to left',
  render: () => <Slant dir="rtl"><Range label="Price" /></Slant>,
  play: async ({ canvasElement }) => {
    const track = canvasElement.querySelector('.sl-slider-range') as HTMLElement
    await expect(getComputedStyle(track).getPropertyValue('--sl-slider-to').trim()).toBe('270deg')
    await expect(track.style.getPropertyValue('--from')).toBe('20%')
    await expect(track.style.getPropertyValue('--to')).toBe('80%')
  },
}

// Inset: a tall track with the name and value drawn inside it, no head row.
// The range input still carries the name and the value; the drawn text is
// hidden from assistive technology, once over the empty track and once in
// the fill.
export const Inset: Story = {
  args: { variant: 'inset', format: value => `${value}%` },
  play: async ({ canvasElement, args }) => {
    const slider = within(canvasElement).getByRole<HTMLInputElement>('slider', { name: 'Volume' })
    const track = slider.closest('.sl-slider-inset') as HTMLElement
    await expect(canvasElement.querySelector('.sl-slider-head')).toBeNull()
    await expect(slider).toHaveAttribute('aria-valuetext', '40%')
    const copies = Array.from(track.querySelectorAll<HTMLElement>('.sl-slider-text'))
    await expect(copies).toHaveLength(2)
    for (const copy of copies) {
      await expect(copy.closest('[aria-hidden="true"]')).not.toBeNull()
      await expect(copy).toHaveTextContent('Volume40%')
    }
    await expect(getComputedStyle(track).height).toBe(getComputedStyle(track.closest('.slant') as HTMLElement).getPropertyValue('--sl-control-md').trim())
    const fill = track.querySelector('.sl-slider-fill') as HTMLElement
    const inner = track.clientWidth
    await expect(Math.abs(fill.getBoundingClientRect().width - inner * 0.4)).toBeLessThan(1)
    // The copy inside the fill is as wide as the track, so it lines up with the other.
    await expect(Math.abs(copies[1].getBoundingClientRect().width - copies[0].getBoundingClientRect().width)).toBeLessThan(1)
    await arrow(slider, 'ArrowRight')
    await expect(args.onValueChange).toHaveBeenLastCalledWith(45)
    for (const copy of copies) await expect(copy).toHaveTextContent('Volume45%')
    await expect(Math.abs(fill.getBoundingClientRect().width - inner * 0.45)).toBeLessThan(1)
  },
}

// Under RTL the inset fill and its text start from the right.
export const InsetRightToLeft: Story = {
  name: 'Inset: right to left',
  args: { variant: 'inset' },
  render: args => <Slant dir="rtl"><Controlled {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const track = canvasElement.querySelector('.sl-slider-inset') as HTMLElement
    const fill = track.querySelector('.sl-slider-fill') as HTMLElement
    const name = track.querySelector('.sl-slider-name') as HTMLElement
    const readout = track.querySelector('.sl-slider-readout') as HTMLElement
    const box = track.getBoundingClientRect()
    await expect(Math.abs(fill.getBoundingClientRect().right - (box.right - 1))).toBeLessThan(1)
    await expect(name.getBoundingClientRect().left).toBeGreaterThan(readout.getBoundingClientRect().left)
  },
}

export const DocsDemo = docsDemo('slider')
