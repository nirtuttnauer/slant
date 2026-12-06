import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { BarPicker, Slant } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const options = [
  { value: 'mon', label: 'Mon', level: 0.5 },
  { value: 'tue', label: 'Tue', level: 0.75 },
  { value: 'wed', label: 'Wed', level: 1 },
  { value: 'thu', label: 'Thu', level: 0.25 },
] as const
type Day = typeof options[number]['value']
// The same days with Tuesday switched off.
const noTuesday = options.map(option => ({ ...option, disabled: option.value === 'tue' }))

// Called with every value BarPicker reports.
const onValueChange = fn()

function Days({ size, initial = 'tue' }: { size?: 'sm' | 'md'; initial?: Day }) {
  const [value, setValue] = useState<Day>(initial)
  return <BarPicker options={options} value={value} onValueChange={next => { setValue(next); onValueChange(next) }} label="Deploys by day" size={size} />
}

const meta = {
  title: 'Slant/Controls/BarPicker',
  component: BarPicker,
  tags: ['slant'],
  ...slantStory,
  render: () => <Days />,
} satisfies Meta<typeof BarPicker>
export default meta
// Rendered with its own state, so the stories take no args.
type Story = StoryObj

const lights = (radio: HTMLElement) => Array.from(radio.querySelectorAll<HTMLElement>('.sl-bar-picker-light'))
const lit = (radio: HTMLElement) => radio.querySelectorAll('.sl-bar-picker-light[data-lit]').length

export const Default: Story = {}
export const Small: Story = { render: () => <Days size="sm" /> }
export const Tones: Story = {
  render: () => <>
    {(['neutral', 'success', 'warning', 'danger'] as const).map(tone =>
      <BarPicker key={tone} options={options} defaultValue="wed" tone={tone} label={`Deploys, ${tone}`} style={{ marginBlockEnd: 12 }} />)}
  </>,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('radiogroup', { name: 'Deploys, warning' })).toHaveAttribute('data-tone', 'warning')
  },
}

// One tab stop; the arrows move the selection, selection follows focus, and
// both directions wrap.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    await expect(radio('Tue')).toBeChecked()
    await expect(within(group).getAllByRole('radio').filter(item => item.tabIndex === 0)).toEqual([radio('Tue')])
    radio('Tue').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(radio('Wed')).toBeChecked()
    await expect(radio('Wed')).toHaveFocus()
    await expect(radio('Tue')).not.toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('wed')
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    await expect(radio('Mon')).toBeChecked()
    await expect(radio('Mon')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(radio('Thu')).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('thu')
    // Up and Down step too, as in any radio group.
    await userEvent.keyboard('{ArrowUp}')
    await expect(radio('Wed')).toBeChecked()
    await userEvent.keyboard('{ArrowDown}')
    await expect(radio('Thu')).toBeChecked()
    await expect(within(group).getAllByRole('radio').filter(item => item.tabIndex === 0)).toEqual([radio('Thu')])
  },
}

// Home and End jump to the first and last column, and choose it.
export const HomeAndEnd: Story = {
  name: 'Home and End',
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    radio('Tue').focus()
    await userEvent.keyboard('{End}')
    await expect(radio('Thu')).toBeChecked()
    await expect(radio('Thu')).toHaveFocus()
    await expect(onValueChange).toHaveBeenLastCalledWith('thu')
    await userEvent.keyboard('{Home}')
    await expect(radio('Mon')).toBeChecked()
    await expect(radio('Mon')).toHaveFocus()
    await expect(onValueChange).toHaveBeenLastCalledWith('mon')
  },
}

// Under RTL, Left and Right swap: Right steps back, Left steps on.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Days /></Slant>,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    radio('Tue').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(radio('Mon')).toBeChecked()
    await expect(radio('Mon')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(radio('Wed')).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('wed')
    // The first column sits at the inline start, which is the right.
    await expect(radio('Mon').getBoundingClientRect().left).toBeGreaterThan(radio('Thu').getBoundingClientRect().left)
  },
}

// A disabled column can't be clicked, and the arrows pass over it. When the
// chosen column is the disabled one, the tab stop falls to the first enabled.
export const DisabledOptions: Story = {
  name: 'Disabled options',
  render: () => <>
    <BarPicker options={noTuesday} defaultValue="mon" onValueChange={onValueChange} label="Deploys by day" />
    <BarPicker options={noTuesday} defaultValue="tue" label="Locked" style={{ marginBlockStart: 12 }} />
  </>,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    await expect(radio('Tue')).toBeDisabled()
    await userEvent.click(radio('Tue'))
    await expect(radio('Mon')).toBeChecked()
    await expect(onValueChange).not.toHaveBeenCalled()
    radio('Mon').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(radio('Wed')).toBeChecked()
    await expect(radio('Wed')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(radio('Mon')).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('mon')
    const locked = within(canvasElement).getByRole('radiogroup', { name: 'Locked' })
    await expect(within(locked).getAllByRole('radio').filter(item => item.tabIndex === 0))
      .toEqual([within(locked).getByRole('radio', { name: 'Mon' })])
  },
}

// `disabled` on the group disables every column and leaves no tab stop.
export const DisabledGroup: Story = {
  name: 'Disabled group',
  render: () => <BarPicker options={options} defaultValue="wed" label="Deploys by day" disabled />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    await expect(group).toHaveAttribute('aria-disabled', 'true')
    for (const radio of within(group).getAllByRole('radio')) {
      await expect(radio).toBeDisabled()
      await expect(radio.tabIndex).toBe(-1)
    }
    await expect(within(group).getByRole('radio', { name: 'Wed' })).toBeChecked()
  },
}

// Each column has `lights` lights, lit from the bottom to round(level ×
// lights). Levels clamp to 0–1, a level that is not a number reads as 0, and
// any level above 0 lights at least one.
const levels = [0, 0.04, 0.3, 0.5, 0.94, 1, 1.6, -0.2, Number.NaN]
export const LitCounts: Story = {
  name: 'Lit counts',
  render: () => <>
    <BarPicker label="Levels" options={levels.map((level, index) => ({ value: `l${index}`, label: `L${index}`, level }))} />
    <BarPicker label="Five lights" lights={5} size="sm" style={{ marginBlockStart: 12 }}
      options={[{ value: 'a', label: 'A', level: 0.5 }, { value: 'b', label: 'B', level: 0.15 }, { value: 'c', label: 'C', level: 1 }]} />
  </>,
  play: async ({ canvasElement }) => {
    const radios = within(within(canvasElement).getByRole('radiogroup', { name: 'Levels' })).getAllByRole('radio')
    await expect(radios.map(lit)).toEqual([0, 1, 2, 4, 8, 8, 8, 0, 0])
    for (const radio of radios) await expect(lights(radio)).toHaveLength(8)
    // The lit lights are the bottom ones: the last in each column.
    await expect(lights(radios[3]).map(light => light.hasAttribute('data-lit'))).toEqual([false, false, false, false, true, true, true, true])
    // The lights are drawing only.
    await expect(radios[3].querySelector('.sl-bar-picker-lights')).toHaveAttribute('aria-hidden', 'true')
    const five = within(within(canvasElement).getByRole('radiogroup', { name: 'Five lights' })).getAllByRole('radio')
    for (const radio of five) await expect(lights(radio)).toHaveLength(5)
    await expect(five.map(lit)).toEqual([3, 1, 5])
  },
}

// The chosen column's lit lights take the tone; the others stay muted.
export const ChosenColumn: Story = {
  name: 'Chosen column',
  render: () => <BarPicker options={options} defaultValue="wed" label="Deploys by day" />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    const firstLit = (name: string) => within(group).getByRole('radio', { name }).querySelector('.sl-bar-picker-light[data-lit]') as HTMLElement
    const colour = (element: HTMLElement) => getComputedStyle(element).backgroundColor
    const accent = getComputedStyle(group).getPropertyValue('--sl-accent').trim()
    const probe = document.createElement('span')
    probe.style.backgroundColor = accent
    group.append(probe)
    const accentColour = colour(probe)
    probe.remove()
    await expect(colour(firstLit('Wed'))).toBe(accentColour)
    await expect(colour(firstLit('Mon'))).not.toBe(accentColour)
  },
}

// A radio is named by its option's aria-label when it has one, else by its text.
export const Names: Story = {
  render: () => <BarPicker label="Deploys by day" options={[
    { value: 'mon', label: 'Mon', level: 0.5, 'aria-label': 'Monday, 9 deploys' },
    { value: 'tue', label: 'Tue', level: 0.8 },
  ]} />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    await expect(within(group).getByRole('radio', { name: 'Monday, 9 deploys' })).toBeChecked()
    await expect(within(group).getByRole('radio', { name: 'Tue' })).not.toBeChecked()
  },
}

// A click selects; exactly one radio, the checked one, is in the tab order.
export const Click: Story = {
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    await userEvent.click(radio('Thu'))
    await expect(onValueChange).toHaveBeenLastCalledWith('thu')
    await expect(radio('Thu')).toHaveAttribute('aria-checked', 'true')
    await expect(radio('Tue')).toHaveAttribute('aria-checked', 'false')
    await expect(within(group).getAllByRole('radio').filter(item => item.tabIndex === 0)).toEqual([radio('Thu')])
  },
}

// Controlled: the value comes from outside. A parent that doesn't take the
// reported value keeps the column it chose.
const heldChange = fn()
export const Controlled: Story = {
  render: () => <BarPicker options={options} value="tue" onValueChange={heldChange} label="Deploys by day" />,
  play: async ({ canvasElement }) => {
    heldChange.mockClear()
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    await userEvent.click(radio('Wed'))
    await expect(heldChange).toHaveBeenLastCalledWith('wed')
    await expect(radio('Tue')).toBeChecked()
    await expect(radio('Wed')).not.toBeChecked()
    radio('Tue').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(heldChange).toHaveBeenLastCalledWith('mon')
    await expect(radio('Tue')).toBeChecked()
  },
}

// Uncontrolled: no `value`, so the picker keeps its own, starting from
// `defaultValue`, or from the first enabled column without one.
export const Uncontrolled: Story = {
  render: () => <>
    <BarPicker options={options} defaultValue="thu" onValueChange={onValueChange} label="Deploys by day" />
    <BarPicker options={options} label="Range" style={{ marginBlockStart: 12 }} />
    <BarPicker options={options.map(option => ({ ...option, disabled: option.value === 'mon' }))} label="No Monday" style={{ marginBlockStart: 12 }} />
  </>,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const period = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    await expect(within(period).getByRole('radio', { name: 'Thu' })).toBeChecked()
    await userEvent.click(within(period).getByRole('radio', { name: 'Mon' }))
    await expect(within(period).getByRole('radio', { name: 'Mon' })).toBeChecked()
    await expect(within(period).getByRole('radio', { name: 'Thu' })).not.toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('mon')
    await userEvent.keyboard('{ArrowRight}')
    await expect(within(period).getByRole('radio', { name: 'Tue' })).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('tue')
    await expect(onValueChange).toHaveBeenCalledTimes(2)
    const range = within(canvasElement).getByRole('radiogroup', { name: 'Range' })
    await expect(within(range).getByRole('radio', { name: 'Mon' })).toBeChecked()
    const noMonday = within(canvasElement).getByRole('radiogroup', { name: 'No Monday' })
    await expect(within(noMonday).getByRole('radio', { name: 'Tue' })).toBeChecked()
  },
}

// With a `name`, a hidden input carries the chosen value into the form;
// a disabled picker submits nothing.
export const FormValue: Story = {
  name: 'Form value',
  render: () => <form>
    <BarPicker options={options} defaultValue="tue" label="Deploys by day" name="day" />
    <BarPicker options={options} defaultValue="mon" label="Locked" name="locked" disabled style={{ marginBlockStart: 12 }} />
  </form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    await expect(new FormData(form).get('day')).toBe('tue')
    within(group).getByRole('radio', { name: 'Tue' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(new FormData(form).get('day')).toBe('wed')
    await userEvent.click(within(group).getByRole('radio', { name: 'Mon' }))
    await expect(new FormData(form).get('day')).toBe('mon')
    await expect(new FormData(form).get('locked')).toBeNull()
  },
}

// The `form` prop ties the hidden input to a form elsewhere on the page.
export const FormAttribute: Story = {
  name: 'Form attribute',
  render: () => <>
    <form id="deploy-filters" />
    <BarPicker options={options} defaultValue="wed" label="Deploys by day" name="day" form="deploy-filters" />
  </>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    await expect(new FormData(form).get('day')).toBe('wed')
  },
}

// The ref reaches the radiogroup, and className and other attributes land on it.
const groupRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: () => <BarPicker ref={groupRef} options={options} label="Deploys by day" className="deploys" data-testid="deploys" />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Deploys by day' })
    await expect(groupRef.current).toBe(group)
    await expect(group).toHaveClass('sl-bar-picker', 'deploys')
    await expect(group).toHaveAttribute('data-testid', 'deploys')
    await expect(group).toHaveAttribute('data-size', 'md')
    await expect(group).toHaveAttribute('data-tone', 'accent')
  },
}

export const DocsDemo = docsDemo('bar-picker')
