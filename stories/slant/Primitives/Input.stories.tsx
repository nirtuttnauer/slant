import { createRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, ButtonGroup, Field, Input, InputGroup, MarkdownEditor, PromptInput, Row, Select, ShortcutRecorder, Stack, TagInput, Textarea, TimeField } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Primitives/Input',
  component: Input,
  tags: ['slant'],
  ...slantStory,
  args: { 'aria-label': 'Project name', placeholder: 'aftur-web', invalid: false, mono: false },
} satisfies Meta<typeof Input>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const States: Story = {
  render: args => <Stack gap={10}>
    <Input {...args} aria-label="Valid" defaultValue="aftur-web" />
    <Input {...args} aria-label="Invalid" defaultValue="Aftur Web!" invalid />
    <Input {...args} aria-label="Monospace" defaultValue="sk-live-1234" mono />
    <Input {...args} aria-label="Read-only" defaultValue="eu-west-1" readOnly />
    <Input {...args} aria-label="Disabled" defaultValue="locked" disabled />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('textbox', { name: 'Valid' })).not.toHaveAttribute('aria-invalid')
    await expect(canvas.getByRole('textbox', { name: 'Invalid' })).toHaveAttribute('aria-invalid', 'true')
    await expect(canvas.getByRole('textbox', { name: 'Monospace' })).toHaveAttribute('data-mono')
    await expect(canvas.getByRole('textbox', { name: 'Read-only' })).toHaveAttribute('readonly')
    await expect(canvas.getByRole('textbox', { name: 'Disabled' })).toBeDisabled()
  },
}

// Three heights, each the control-scale token for its size (md by default).
export const Sizes: Story = {
  render: args => <Stack gap={10}>
    <Input {...args} aria-label="Small" size="sm" />
    <Input {...args} aria-label="Medium" />
    <Input {...args} aria-label="Large" size="lg" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const [name, size] of [['Small', 'sm'], ['Medium', 'md'], ['Large', 'lg']] as const) {
      const input = canvas.getByRole('textbox', { name })
      const token = Number.parseFloat(getComputedStyle(input).getPropertyValue(`--sl-control-${size}`))
      await expect(input).toHaveAttribute('data-size', size)
      await expect(token).toBeGreaterThan(0)
      await expect(input.getBoundingClientRect().height).toBeCloseTo(token, 0)
      // `size` is the control's height, never the native width attribute.
      await expect(input).not.toHaveAttribute('size')
    }
  },
}

// htmlSize is the native `size` attribute, the width in characters, which
// shows where the input is not stretched: here, in bars that hug their content.
export const HtmlSize: Story = {
  name: 'htmlSize',
  render: args => <Row gap={16}>
    <ButtonGroup attached><Input {...args} aria-label="Code" htmlSize={6} mono /><Button>Apply</Button></ButtonGroup>
    <ButtonGroup attached><Input {...args} aria-label="Coupon" htmlSize={24} mono /><Button>Redeem</Button></ButtonGroup>
  </Row>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const short = canvas.getByRole('textbox', { name: 'Code' })
    const long = canvas.getByRole('textbox', { name: 'Coupon' })
    await expect(short).toHaveAttribute('size', '6')
    await expect(short).toHaveAttribute('data-size', 'md')
    await expect(long).toHaveAttribute('size', '24')
    await expect(long.getBoundingClientRect().width).toBeGreaterThan(short.getBoundingClientRect().width * 2)
  },
}

// In an attached ButtonGroup the input joins the bar: it shares borders with
// the buttons beside it, only the bar's outer corners are round, and it takes
// the group's size. In a spaced group, or outside one, it stays a plain field.
export const InButtonGroup: Story = {
  name: 'In a button group',
  render: args => <Stack gap={14}>
    <ButtonGroup attached size="sm" label="Search">
      <Button>All</Button>
      <Input {...args} aria-label="Query" placeholder="Filter tasks" />
      <Button variant="primary">Go</Button>
    </ButtonGroup>
    <ButtonGroup attached label="Invite">
      <Input {...args} aria-label="Invite email" placeholder="name@team.dev" />
      <Button>Invite</Button>
    </ButtonGroup>
    <ButtonGroup attached orientation="vertical" label="Range">
      <Input {...args} aria-label="From" placeholder="From" />
      <Input {...args} aria-label="To" placeholder="To" />
    </ButtonGroup>
    <ButtonGroup label="Spaced"><Input {...args} aria-label="Spaced" /><Button>Save</Button></ButtonGroup>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const radii = (element: HTMLElement) => {
      const style = getComputedStyle(element)
      return [style.borderStartStartRadius, style.borderStartEndRadius, style.borderEndEndRadius, style.borderEndStartRadius].map(px => px !== '0px')
    }

    // Between two buttons: no round corners, and its start border under the first button's end.
    const query = canvas.getByRole('textbox', { name: 'Query' })
    await expect(query).toHaveAttribute('data-attached', 'horizontal')
    await expect(query).toHaveAttribute('data-size', 'sm')
    await expect(query.getBoundingClientRect().height).toBeCloseTo(canvas.getByRole('button', { name: 'All' }).getBoundingClientRect().height, 0)
    await expect(radii(query)).toEqual([false, false, false, false])
    await expect(getComputedStyle(query).marginInlineStart).toBe('-1px')

    // First in the bar: round at the start only.
    const invite = canvas.getByRole('textbox', { name: 'Invite email' })
    await expect(invite).toHaveAttribute('data-size', 'md')
    await expect(radii(invite)).toEqual([true, false, false, true])
    // Focused, it rises over its neighbour so the whole accent border shows.
    invite.focus()
    await expect(getComputedStyle(invite).zIndex).toBe('1')

    // A column: the top one round at the top, the bottom one at the bottom.
    await expect(canvas.getByRole('textbox', { name: 'From' })).toHaveAttribute('data-attached', 'vertical')
    await expect(radii(canvas.getByRole('textbox', { name: 'From' }))).toEqual([true, true, false, false])
    await expect(radii(canvas.getByRole('textbox', { name: 'To' }))).toEqual([false, false, true, true])

    await expect(canvas.getByRole('textbox', { name: 'Spaced' })).not.toHaveAttribute('data-attached')
  },
}

// In a Field: the label names the input; the description and, while invalid,
// the error describe it; the field's required state reaches it.
export const InField: Story = {
  name: 'In a field',
  render: ({ invalid: _invalid, 'aria-label': _label, ...args }) => <Field invalid required style={{ maxWidth: 360 }}>
    <Field.Label>Workspace</Field.Label>
    <Input {...args} />
    <Field.Description>Lowercase letters, digits and dashes.</Field.Description>
    <Field.Error>Use three characters or more.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Workspace' })
    await expect(input).toBeRequired()
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveAccessibleDescription('Lowercase letters, digits and dashes. Use three characters or more.')
  },
}

// Uncontrolled in a form: it keeps its own text, a `name` submits it, and the
// ref and attributes reach the <input>.
const inputRef = createRef<HTMLInputElement>()
export const FormAndRef: Story = {
  name: 'Form and ref',
  args: { onChange: fn() },
  render: args => <form><Input {...args} ref={inputRef} name="workspace" defaultValue="aftur" className="workspace-input" data-testid="workspace" /></form>,
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Project name' })
    const form = canvasElement.querySelector('form') as HTMLFormElement
    await expect(inputRef.current).toBe(input)
    await expect(input).toHaveClass('sl-input', 'workspace-input')
    await expect(input).toHaveAttribute('data-testid', 'workspace')
    await expect(new FormData(form).get('workspace')).toBe('aftur')
    await userEvent.type(input, '-web')
    await expect(new FormData(form).get('workspace')).toBe('aftur-web')
    await expect(args.onChange).toHaveBeenCalledTimes(4)
  },
}

// A CSS colour as [r, g, b] from 0 to 255, read back from a canvas pixel, so
// the color(srgb …) that color-mix() computes to reads as well as rgb() does.
function rgbOf(color: string) {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('No canvas')
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)]
}

// WCAG contrast between two CSS colours.
function contrast(a: string, b: string) {
  const luminance = (color: string) => {
    const [r, g, b] = rgbOf(color).map(value => {
      const channel = value / 255
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

const grounds = ['--sl-bg', '--sl-surface', '--sl-surface-2']
const edged = ['.sl-input', '.sl-textarea', '.sl-input-group', '.sl-select', '.sl-tag-input', '.sl-time-field', '.sl-prompt', '.sl-markdown-editor', '.sl-shortcut-recorder']

// Input and every field drawn like it take --sl-line-field for their edge, a
// hairline that holds 3:1 (WCAG 1.4.11) on each ground a field sits on, in
// every theme. A bare field inside a group, the composer or the Markdown
// editor has no edge of its own: the frame's is the one that counts.
export const FieldEdges: Story = {
  name: 'Field edges',
  render: args => <Stack gap={0}>
    {grounds.map(ground => <div key={ground} data-ground={ground} style={{ background: `var(${ground})`, padding: 12 }}>
      <Stack gap={8}>
        <Input {...args} aria-label={`Input on ${ground}`} />
        <Textarea aria-label={`Textarea on ${ground}`} rows={2} />
        <InputGroup><Input aria-label={`Grouped input on ${ground}`} /></InputGroup>
        <Select label={`Select on ${ground}`} options={[{ value: 'eu', label: 'eu-west-1' }]} />
        <TagInput aria-label={`Tags on ${ground}`} defaultValue={['web']} />
        <TimeField aria-label={`Time on ${ground}`} defaultValue="09:30" />
        <PromptInput label={`Message on ${ground}`} />
        <MarkdownEditor label={`Notes on ${ground}`} />
        <ShortcutRecorder label={`Shortcut on ${ground}`} />
      </Stack>
    </div>)}
  </Stack>,
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>('.slant')
    if (!root) throw new Error('No Slant root')
    const probe = document.createElement('span')
    probe.style.color = 'var(--sl-line-field)'
    root.append(probe)
    const edge = getComputedStyle(probe).color
    probe.remove()
    for (const ground of canvasElement.querySelectorAll<HTMLElement>('[data-ground]')) {
      const fill = getComputedStyle(ground).backgroundColor
      const fields = edged.flatMap(selector => [...ground.querySelectorAll<HTMLElement>(`${selector}:not([data-grouped], .sl-prompt-field, .sl-markdown-editor-field)`)])
      await expect(fields).toHaveLength(edged.length)
      for (const field of fields) {
        const style = getComputedStyle(field)
        await expect(style.borderTopStyle).toBe('solid')
        await expect(rgbOf(style.borderTopColor)).toEqual(rgbOf(edge))
        await expect(contrast(style.borderTopColor, fill)).toBeGreaterThanOrEqual(3)
      }
    }
  },
}

export const DocsDemo = docsDemo('input')
