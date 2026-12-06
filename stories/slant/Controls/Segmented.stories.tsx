import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Segmented, Slant } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const options = [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }] as const
type Period = typeof options[number]['value']
// The same periods with Week switched off.
const noWeek = options.map(option => ({ ...option, disabled: option.value === 'week' }))

// Called with every value Segmented reports.
const onValueChange = fn()

function Periods({ size }: { size?: 'sm' | 'md' }) {
  const [value, setValue] = useState<Period>('week')
  return <Segmented options={options} value={value} onValueChange={next => { setValue(next); onValueChange(next) }} label="Period" size={size} />
}

const meta = {
  title: 'Slant/Controls/Segmented',
  component: Segmented,
  tags: ['slant'],
  ...slantStory,
  render: () => <Periods />,
} satisfies Meta<typeof Segmented>
export default meta
// Rendered with its own state, so the stories take no args.
type Story = StoryObj

export const Default: Story = {}
export const Small: Story = { render: () => <Periods size="sm" /> }

// One tab stop; the arrows move the selection, and selection follows focus.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Period' })
    const week = within(group).getByRole('radio', { name: 'Week' })
    await expect(week).toBeChecked()
    week.focus()
    await userEvent.keyboard('{ArrowRight}')
    const month = within(group).getByRole('radio', { name: 'Month' })
    await expect(month).toBeChecked()
    await expect(month).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(within(group).getByRole('radio', { name: 'Day' })).toBeChecked()
  },
}

// Left and Up step back, Right and Down step on, and both directions wrap;
// each step reports the new value and moves focus with it.
export const ArrowsWrap: Story = {
  name: 'Arrows wrap',
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Period' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    radio('Week').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(radio('Day')).toBeChecked()
    await expect(radio('Day')).toHaveFocus()
    await expect(onValueChange).toHaveBeenLastCalledWith('day')
    await userEvent.keyboard('{ArrowUp}')
    await expect(radio('Month')).toBeChecked()
    await expect(radio('Month')).toHaveFocus()
    await expect(onValueChange).toHaveBeenLastCalledWith('month')
    await userEvent.keyboard('{ArrowDown}')
    await expect(radio('Day')).toBeChecked()
    await expect(radio('Day')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(radio('Week')).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('week')
  },
}

// A click selects; exactly one radio, the checked one, is in the tab order.
export const ClickAndTabStop: Story = {
  name: 'Click and tab stop',
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Period' })
    const tabStops = () => within(group).getAllByRole('radio').filter(radio => radio.tabIndex === 0)
    await expect(tabStops()).toEqual([within(group).getByRole('radio', { name: 'Week' })])
    await userEvent.click(within(group).getByRole('radio', { name: 'Month' }))
    await expect(onValueChange).toHaveBeenLastCalledWith('month')
    await expect(within(group).getByRole('radio', { name: 'Month' })).toHaveAttribute('aria-checked', 'true')
    await expect(within(group).getByRole('radio', { name: 'Week' })).toHaveAttribute('aria-checked', 'false')
    await expect(tabStops()).toEqual([within(group).getByRole('radio', { name: 'Month' })])
  },
}

// Uncontrolled: no `value`, so the group keeps its own, starting from
// `defaultValue`, or from the first option without one.
export const Uncontrolled: Story = {
  render: () => <>
    <Segmented options={options} defaultValue="month" onValueChange={onValueChange} label="Period" />
    <Segmented options={options} label="Range" />
  </>,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const period = within(canvasElement).getByRole('radiogroup', { name: 'Period' })
    await expect(within(period).getByRole('radio', { name: 'Month' })).toBeChecked()
    await userEvent.click(within(period).getByRole('radio', { name: 'Day' }))
    await expect(within(period).getByRole('radio', { name: 'Day' })).toBeChecked()
    await expect(within(period).getByRole('radio', { name: 'Month' })).not.toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('day')
    await userEvent.keyboard('{ArrowRight}')
    await expect(within(period).getByRole('radio', { name: 'Week' })).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('week')
    await expect(onValueChange).toHaveBeenCalledTimes(2)
    const range = within(canvasElement).getByRole('radiogroup', { name: 'Range' })
    await expect(within(range).getByRole('radio', { name: 'Day' })).toBeChecked()
  },
}

// A disabled option can't be clicked, and the arrows pass over it. When the
// chosen option is the disabled one, the tab stop falls to the first enabled.
export const DisabledOptions: Story = {
  name: 'Disabled options',
  render: () => <>
    <Segmented options={noWeek} defaultValue="day" onValueChange={onValueChange} label="Period" />
    <Segmented options={noWeek} defaultValue="week" label="Locked" />
  </>,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Period' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    await expect(radio('Week')).toBeDisabled()
    await userEvent.click(radio('Week'))
    await expect(radio('Day')).toBeChecked()
    await expect(onValueChange).not.toHaveBeenCalled()
    radio('Day').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(radio('Month')).toBeChecked()
    await expect(radio('Month')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(radio('Day')).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('day')
    const locked = within(canvasElement).getByRole('radiogroup', { name: 'Locked' })
    await expect(within(locked).getAllByRole('radio').filter(item => item.tabIndex === 0))
      .toEqual([within(locked).getByRole('radio', { name: 'Day' })])
  },
}

// `disabled` on the group disables every option and leaves no tab stop.
export const DisabledGroup: Story = {
  name: 'Disabled group',
  render: () => <Segmented options={options} defaultValue="week" label="Period" disabled />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Period' })
    await expect(group).toHaveAttribute('aria-disabled', 'true')
    for (const radio of within(group).getAllByRole('radio')) {
      await expect(radio).toBeDisabled()
      await expect(radio.tabIndex).toBe(-1)
    }
    await expect(within(group).getByRole('radio', { name: 'Week' })).toBeChecked()
  },
}

// Under RTL, Left and Right swap: Right steps back, Left steps on.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Periods /></Slant>,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Period' })
    const radio = (name: string) => within(group).getByRole('radio', { name })
    radio('Week').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(radio('Day')).toBeChecked()
    await expect(radio('Day')).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(radio('Month')).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith('month')
    // Up and Down don't depend on direction.
    await userEvent.keyboard('{ArrowDown}')
    await expect(radio('Day')).toBeChecked()
  },
}

// With a `name`, a hidden input carries the chosen value into the form;
// a disabled group submits nothing.
export const FormValue: Story = {
  name: 'Form value',
  render: () => <form>
    <Segmented options={options} defaultValue="week" label="Period" name="period" />
    <Segmented options={options} defaultValue="day" label="Locked" name="locked" disabled />
  </form>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Period' })
    await expect(new FormData(form).get('period')).toBe('week')
    within(group).getByRole('radio', { name: 'Week' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(new FormData(form).get('period')).toBe('month')
    await expect(new FormData(form).get('locked')).toBeNull()
  },
}

// The ref reaches the radiogroup, and className and other attributes land on it.
const groupRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: () => <Segmented ref={groupRef} options={options} label="Period" className="periods" data-testid="periods" />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Period' })
    await expect(groupRef.current).toBe(group)
    await expect(group).toHaveClass('sl-segmented', 'periods')
    await expect(group).toHaveAttribute('data-testid', 'periods')
  },
}

export const DocsDemo = docsDemo('segmented')
