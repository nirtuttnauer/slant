import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Row, Slant, XYPad, type XYPadProps, type XYPadValue } from '@tutn/slant'
import { expect, fireEvent, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// Called with every value the pads report.
const onValueChange = fn()
// Called by a pad whose parent turns every change down.
const onRefused = fn()

const degrees = (value: number) => `${value > 0 ? '+' : ''}${value}°`

type LightProps = Omit<XYPadProps, 'value' | 'onValueChange' | 'label'> & { label?: string; initial?: XYPadValue }

// A controlled pad, at x 40 and y 60 unless told otherwise.
function Light({ label = 'Light', initial = { x: 40, y: 60 }, ...props }: LightProps) {
  const [value, setValue] = useState(initial)
  return <XYPad {...props} label={label} value={value} onValueChange={next => { setValue(next); onValueChange(next) }} />
}

// The pad's group, its two range inputs (named X and Y unless the axes say
// otherwise), the field and the readout.
function pad(canvasElement: HTMLElement, name = 'Light', axes: [string, string] = ['X', 'Y']) {
  const group = within(canvasElement).getByRole('group', { name })
  return {
    group,
    x: within(group).getByRole<HTMLInputElement>('slider', { name: axes[0] }),
    y: within(group).getByRole<HTMLInputElement>('slider', { name: axes[1] }),
    field: group.querySelector('.sl-xy-pad-field') as HTMLElement,
    thumb: group.querySelector('.sl-xy-pad-thumb') as HTMLElement,
    readout: group.querySelector('.sl-xy-pad-readout') as HTMLElement,
  }
}

// The client point `across` the field from its left edge and `up` from its
// bottom edge, as fractions of its size.
function point(field: HTMLElement, across: number, up: number) {
  const rect = field.getBoundingClientRect()
  return { clientX: rect.left + across * rect.width, clientY: rect.bottom - up * rect.height }
}
// A left-button mouse press, as the pointer events carry it.
const press = { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 }

// Where the thumb's centre sits.
function centre(element: HTMLElement) {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

const meta = {
  title: 'Slant/Controls/XYPad',
  component: XYPad,
  tags: ['slant'],
  ...slantStory,
  render: () => <Light />,
} satisfies Meta<typeof XYPad>
export default meta
// Rendered with its own state, so the stories take no args.
type Story = StoryObj

export const Default: Story = {}

// Three sides on the control scale: 140, 200 and 260px.
export const Sizes: Story = {
  render: () => <Row gap={24} align="start">
    <Light label="Small" size="sm" />
    <Light label="Medium" />
    <Light label="Large" size="lg" />
  </Row>,
  play: async ({ canvasElement }) => {
    for (const [name, side] of [['Small', 140], ['Medium', 200], ['Large', 260]] as const) {
      const { field } = pad(canvasElement, name)
      const rect = field.getBoundingClientRect()
      await expect(Math.round(rect.width)).toBe(side)
      await expect(Math.round(rect.height)).toBe(side)
    }
  },
}

// A group named by `label` holding two range inputs, one per axis, each with
// its own name, orientation and value text; X is the one tab stop. The thumb
// sits at the value (x 40 left of centre, y 60 above it), and the readout,
// hidden from assistive technology, shows both values.
export const Structure: Story = {
  play: async ({ canvasElement }) => {
    const { group, x, y, field, thumb, readout } = pad(canvasElement)
    await expect(group).toHaveClass('sl-xy-pad')
    await expect(group).toHaveAttribute('data-size', 'md')
    for (const [input, orientation] of [[x, 'horizontal'], [y, 'vertical']] as const) {
      await expect(input).toHaveAttribute('type', 'range')
      await expect(input).toHaveClass('sl-xy-pad-input')
      await expect(input).toHaveAttribute('aria-roledescription', '2D slider')
      await expect(input).toHaveAttribute('aria-orientation', orientation)
      await expect(input).toHaveAttribute('min', '0')
      await expect(input).toHaveAttribute('max', '100')
      await expect(input).toHaveAttribute('step', '1')
      await expect(input).not.toHaveAttribute('name')
    }
    await expect(x).toHaveValue('40')
    await expect(x).toHaveAttribute('aria-valuetext', '40')
    await expect(y).toHaveValue('60')
    await expect(y).toHaveAttribute('aria-valuetext', '60')
    await expect(x.tabIndex).toBe(0)
    await expect(y.tabIndex).toBe(-1)
    await expect(readout).toHaveTextContent('X 40 · Y 60')
    await expect(readout).toHaveAttribute('aria-hidden', 'true')
    const middle = centre(field)
    await expect(centre(thumb).x).toBeLessThan(middle.x)
    await expect(centre(thumb).y).toBeLessThan(middle.y)
  },
}

// Left and Right move x and keep focus on X; Up and Down move y (Up raises it)
// and take focus to Y, which becomes the tab stop; Left or Right from Y brings
// focus back to X. Every step reports both values.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const { x, y, readout } = pad(canvasElement)
    x.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(x).toHaveValue('41')
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 41, y: 60 })
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(x).toHaveValue('39')
    await expect(x).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(y).toHaveValue('61')
    await expect(y).toHaveFocus()
    await expect(y.tabIndex).toBe(0)
    await expect(x.tabIndex).toBe(-1)
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 39, y: 61 })
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    await expect(y).toHaveValue('59')
    await userEvent.keyboard('{ArrowRight}')
    await expect(x).toHaveValue('40')
    await expect(x).toHaveFocus()
    await expect(x.tabIndex).toBe(0)
    await expect(y.tabIndex).toBe(-1)
    await expect(readout).toHaveTextContent('X 40 · Y 59')
    await expect(onValueChange).toHaveBeenCalledTimes(7)
  },
}

// Shift multiplies the step: ten steps by default, or `largeStep` when given.
export const ShiftSteps: Story = {
  name: 'Shift steps',
  render: () => <Row gap={24} align="start">
    <Light />
    <Light label="Coarse" largeStep={25} />
  </Row>,
  play: async ({ canvasElement }) => {
    const light = pad(canvasElement)
    light.x.focus()
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    await expect(light.x).toHaveValue('50')
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}')
    await expect(light.y).toHaveValue('70')
    await expect(light.y).toHaveFocus()
    await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}')
    await expect(light.y).toHaveValue('50')
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}')
    await expect(light.x).toHaveValue('40')
    await expect(light.x).toHaveFocus()
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 40, y: 50 })

    const coarse = pad(canvasElement, 'Coarse')
    coarse.x.focus()
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    await expect(coarse.x).toHaveValue('65')
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}')
    await expect(coarse.y).toHaveValue('85')
    await userEvent.keyboard('{PageDown}')
    await expect(coarse.y).toHaveValue('60')
  },
}

// Page Up and Page Down move y by the large step from either input, take
// focus to Y, and stop at the end of the axis.
export const PageKeys: Story = {
  name: 'Page Up and Page Down',
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const { x, y } = pad(canvasElement)
    x.focus()
    await userEvent.keyboard('{PageUp}')
    await expect(y).toHaveValue('70')
    await expect(y).toHaveFocus()
    await expect(y.tabIndex).toBe(0)
    await userEvent.keyboard('{PageDown}{PageDown}')
    await expect(y).toHaveValue('50')
    await expect(x).toHaveValue('40')
    await userEvent.keyboard('{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}')
    await expect(y).toHaveValue('100')
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 40, y: 100 })
    // At the top, another Page Up changes nothing and reports nothing.
    const calls = onValueChange.mock.calls.length
    await userEvent.keyboard('{PageUp}')
    await expect(onValueChange).toHaveBeenCalledTimes(calls)
  },
}

// Home and End send x to its ends, from either input, and focus X.
export const HomeEnd: Story = {
  name: 'Home and End',
  play: async ({ canvasElement }) => {
    const { x, y } = pad(canvasElement)
    x.focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(y).toHaveFocus()
    await userEvent.keyboard('{End}')
    await expect(x).toHaveValue('100')
    await expect(x).toHaveFocus()
    await expect(x.tabIndex).toBe(0)
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 100, y: 61 })
    await userEvent.keyboard('{Home}')
    await expect(x).toHaveValue('0')
    await expect(y).toHaveValue('61')
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 0, y: 61 })
  },
}

// Values clamp to the axis and snap to its step: an uncontrolled pad starts at
// the centre snapped (5 → 6 on a step of 3), End stops at the last step under
// max, and decimal steps come out clean (0.8, not 0.8000000000000002).
export const ClampAndSnap: Story = {
  name: 'Clamp and snap',
  render: () => <XYPad label="Grid" x={{ min: 0, max: 10, step: 3 }} y={{ min: 0, max: 1, step: 0.1 }} onValueChange={onValueChange} />,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const { x, y } = pad(canvasElement, 'Grid')
    await expect(x).toHaveValue('6')
    await expect(y).toHaveValue('0.5')
    x.focus()
    await userEvent.keyboard('{End}')
    await expect(x).toHaveValue('9')
    await userEvent.keyboard('{ArrowRight}')
    await expect(x).toHaveValue('9')
    await expect(onValueChange).toHaveBeenCalledTimes(1)
    await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}')
    await expect(y).toHaveValue('0.8')
    await expect(y).toHaveAttribute('aria-valuetext', '0.8')
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 9, y: 0.8 })
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}')
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 9, y: 1 })
    await userEvent.keyboard('{Home}')
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 0, y: 1 })
    await expect(onValueChange).toHaveBeenCalledTimes(6)
  },
}

// One tab stop for the pad: the axis used last. Tab leaves the pad from it,
// and Shift+Tab comes back to it.
export const TabStop: Story = {
  name: 'Tab stop',
  render: () => <Row gap={24} align="start"><Light /><Button size="sm">Apply</Button></Row>,
  play: async ({ canvasElement }) => {
    const { x, y } = pad(canvasElement)
    const apply = within(canvasElement).getByRole('button', { name: 'Apply' })
    x.focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(y).toHaveFocus()
    await userEvent.tab()
    await expect(apply).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(y).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(x).toHaveFocus()
    await userEvent.tab()
    await expect(apply).toHaveFocus()
    await userEvent.tab({ shift: true })
    await expect(x).toHaveFocus()
  },
}

// A press sets both values from the point (the top is y's max) and focuses X;
// dragging carries the thumb, clamping past the edges; release ends the drag.
// Only the primary button starts one.
export const PointerDrag: Story = {
  name: 'Pointer drag',
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const { x, y, field, thumb } = pad(canvasElement)
    x.focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(y).toHaveFocus()
    const start = point(field, 0.25, 0.75)
    await fireEvent.pointerDown(field, { ...press, ...start })
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 25, y: 75 })
    await expect(x).toHaveFocus()
    await expect(x.tabIndex).toBe(0)
    await expect(field).toHaveAttribute('data-dragging')
    await expect(Math.abs(centre(thumb).x - start.clientX)).toBeLessThan(1.5)
    await expect(Math.abs(centre(thumb).y - start.clientY)).toBeLessThan(1.5)
    await fireEvent.pointerMove(field, { ...press, ...point(field, 0.8, 0.1) })
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 80, y: 10 })
    await fireEvent.pointerMove(field, { ...press, ...point(field, 1.3, -0.2) })
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 100, y: 0 })
    await expect(x).toHaveValue('100')
    await expect(y).toHaveValue('0')
    await fireEvent.pointerUp(field, { ...press, buttons: 0, ...point(field, 1.3, -0.2) })
    await expect(field).not.toHaveAttribute('data-dragging')
    const calls = onValueChange.mock.calls.length
    await fireEvent.pointerMove(field, { ...press, buttons: 0, ...point(field, 0.5, 0.5) })
    await fireEvent.pointerDown(field, { ...press, button: 2, buttons: 2, ...point(field, 0.5, 0.5) })
    await expect(onValueChange).toHaveBeenCalledTimes(calls)
    await expect(field).not.toHaveAttribute('data-dragging')
  },
}

// Under RTL the pad mirrors: x runs from the right, so Right lowers it and
// Left raises it, and a press near the left edge is near x's max. Up and Down
// don't depend on direction.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Light /></Slant>,
  play: async ({ canvasElement }) => {
    const { x, y, field, thumb } = pad(canvasElement)
    await expect(centre(thumb).x).toBeGreaterThan(centre(field).x)
    x.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(x).toHaveValue('39')
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')
    await expect(x).toHaveValue('41')
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    await expect(x).toHaveValue('31')
    await expect(x).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(y).toHaveValue('61')
    await expect(y).toHaveFocus()
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 31, y: 61 })
    await fireEvent.pointerDown(field, { ...press, ...point(field, 0.1, 0.5) })
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 90, y: 50 })
    await fireEvent.pointerUp(field, { ...press, buttons: 0 })
  },
}

// `format` shapes each axis's value text and the readout; the callback still
// gets numbers. Axis labels name the inputs.
export const Formatted: Story = {
  render: () => <Light label="Camera" initial={{ x: 0, y: 10 }}
    x={{ min: -45, max: 45, label: 'Pan', format: degrees }} y={{ min: -30, max: 30, step: 5, label: 'Tilt', format: degrees }} />,
  play: async ({ canvasElement }) => {
    const { x: pan, y: tilt, readout } = pad(canvasElement, 'Camera', ['Pan', 'Tilt'])
    await expect(pan).toHaveAttribute('aria-valuetext', '0°')
    await expect(tilt).toHaveAttribute('aria-valuetext', '+10°')
    await expect(tilt).toHaveAttribute('min', '-30')
    await expect(tilt).toHaveAttribute('step', '5')
    await expect(readout).toHaveTextContent('Pan 0° · Tilt +10°')
    pan.focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(pan).toHaveAttribute('aria-valuetext', '-1°')
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: -1, y: 10 })
    await userEvent.keyboard('{ArrowDown}')
    await expect(tilt).toHaveAttribute('aria-valuetext', '+5°')
    await expect(readout).toHaveTextContent('Pan -1° · Tilt +5°')
  },
}

// Uncontrolled: no `value`, so the pad keeps its own, starting from
// `defaultValue`, or from the centre of each axis without one.
export const Uncontrolled: Story = {
  render: () => <Row gap={24} align="start">
    <XYPad label="Light" defaultValue={{ x: 10, y: 20 }} onValueChange={onValueChange} />
    <XYPad label="Fill" />
  </Row>,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const { x, y, readout } = pad(canvasElement)
    await expect(x).toHaveValue('10')
    await expect(y).toHaveValue('20')
    x.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowUp}')
    await expect(x).toHaveValue('11')
    await expect(y).toHaveValue('21')
    await expect(readout).toHaveTextContent('X 11 · Y 21')
    await expect(onValueChange).toHaveBeenLastCalledWith({ x: 11, y: 21 })
    await expect(onValueChange).toHaveBeenCalledTimes(2)
    const fill = pad(canvasElement, 'Fill')
    await expect(fill.x).toHaveValue('50')
    await expect(fill.y).toHaveValue('50')
  },
}

function Held() {
  const [value, setValue] = useState<XYPadValue>({ x: 40, y: 60 })
  return <Row gap={24} align="start">
    <XYPad label="Light" value={value} onValueChange={next => { setValue(next); onValueChange(next) }} />
    <Button size="sm" onClick={() => setValue({ x: 50, y: 50 })}>Centre</Button>
    <XYPad label="Locked" value={{ x: 40, y: 60 }} onValueChange={onRefused} />
  </Row>
}

// Controlled: the pad shows the value it's given. The parent can move it, and
// a parent that turns changes down keeps it still while hearing each request.
export const Controlled: Story = {
  render: () => <Held />,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    onRefused.mockClear()
    const light = pad(canvasElement)
    light.x.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(light.x).toHaveValue('41')
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Centre' }))
    await expect(light.x).toHaveValue('50')
    await expect(light.y).toHaveValue('50')
    await expect(light.readout).toHaveTextContent('X 50 · Y 50')
    await expect(onValueChange).toHaveBeenCalledTimes(1)

    const locked = pad(canvasElement, 'Locked')
    locked.x.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(onRefused).toHaveBeenLastCalledWith({ x: 41, y: 60 })
    await expect(locked.x).toHaveValue('40')
    await userEvent.keyboard('{ArrowRight}')
    await expect(onRefused).toHaveBeenCalledTimes(2)
    await expect(onRefused).toHaveBeenLastCalledWith({ x: 41, y: 60 })
    await fireEvent.pointerDown(locked.field, { ...press, ...point(locked.field, 0.5, 0.5) })
    await fireEvent.pointerUp(locked.field, { ...press, buttons: 0 })
    await expect(onRefused).toHaveBeenLastCalledWith({ x: 50, y: 50 })
    await expect(locked.x).toHaveValue('40')
    await expect(locked.readout).toHaveTextContent('X 40 · Y 60')
  },
}

// With a `name`, the two inputs submit as name-x and name-y (with `form`, from
// outside the form too); a disabled pad submits nothing.
export const FormValue: Story = {
  name: 'Form value',
  render: () => <Row gap={24} align="start">
    <form id="xy-pad-form">
      <Row gap={24} align="start">
        <XYPad label="Light" name="light" defaultValue={{ x: 40, y: 60 }} />
        <XYPad label="Locked" name="locked" disabled />
      </Row>
    </form>
    <XYPad label="Fill" name="fill" form="xy-pad-form" defaultValue={{ x: 5, y: 95 }} />
  </Row>,
  play: async ({ canvasElement }) => {
    const form = canvasElement.querySelector('form') as HTMLFormElement
    const data = () => new FormData(form)
    await expect([...data().entries()]).toEqual([['light-x', '40'], ['light-y', '60'], ['fill-x', '5'], ['fill-y', '95']])
    const { x } = pad(canvasElement)
    x.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowUp}')
    await expect(data().get('light-x')).toBe('41')
    await expect(data().get('light-y')).toBe('61')
    await expect(data().get('locked-x')).toBeNull()
  },
}

// Disabled: the group says so, both inputs are disabled (so out of the tab
// order), and a press changes nothing.
export const Disabled: Story = {
  render: () => <XYPad label="Light" defaultValue={{ x: 40, y: 60 }} onValueChange={onValueChange} disabled />,
  play: async ({ canvasElement }) => {
    onValueChange.mockClear()
    const { group, x, y, field } = pad(canvasElement)
    await expect(group).toHaveAttribute('aria-disabled', 'true')
    await expect(group).toHaveAttribute('data-disabled')
    await expect(x).toBeDisabled()
    await expect(y).toBeDisabled()
    await fireEvent.pointerDown(field, { ...press, ...point(field, 0.9, 0.9) })
    await fireEvent.pointerMove(field, { ...press, ...point(field, 0.1, 0.1) })
    await fireEvent.pointerUp(field, { ...press, buttons: 0 })
    await expect(field).not.toHaveAttribute('data-dragging')
    await expect(x).not.toHaveFocus()
    await expect(x).toHaveValue('40')
    await expect(onValueChange).not.toHaveBeenCalled()
  },
}

// The ref reaches the group, and className, style and other attributes land on it.
const padRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: () => <XYPad ref={padRef} label="Light" className="light-pad" data-testid="light" style={{ marginInlineStart: 8 }} />,
  play: async ({ canvasElement }) => {
    const { group, x } = pad(canvasElement)
    await expect(padRef.current).toBe(group)
    await expect(group).toHaveClass('sl-xy-pad', 'light-pad')
    await expect(group).toHaveAttribute('data-testid', 'light')
    await expect(group.style.marginInlineStart).toBe('8px')
    await expect(x).not.toHaveClass('light-pad')
  },
}

export const DocsDemo = docsDemo('xy-pad')
