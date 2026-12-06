import { createRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Field, Input, InputGroup, MailIcon, Slant, Stack } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// A token's colour as the browser resolves it, to compare with a computed border.
function tokenColor(inside: HTMLElement, token: string) {
  const probe = document.createElement('span')
  probe.style.color = `var(${token})`
  inside.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

const meta = {
  title: 'Slant/Forms/InputGroup',
  component: InputGroup,
  tags: ['slant'],
  ...slantStory,
  args: { leading: 'https://', trailing: '.tutn.io', size: 'md' },
  render: args => <InputGroup {...args} style={{ maxWidth: 360 }}>
    <Input aria-label="Workspace address" placeholder="aftur" />
  </InputGroup>,
} satisfies Meta<typeof InputGroup>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// The addons sit either side of the input, marked by side; the input inside
// goes bare (data-grouped) and takes the group's size.
export const Addons: Story = {
  render: args => <Stack gap={12} style={{ maxWidth: 360 }}>
    <InputGroup {...args}><Input aria-label="Workspace address" defaultValue="aftur" /></InputGroup>
    <InputGroup leading={<MailIcon size={15} />}><Input type="email" aria-label="Email" placeholder="nir@tutn.io" /></InputGroup>
    <InputGroup><Input aria-label="Plain" placeholder="No addons" /></InputGroup>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const address = canvas.getByRole('textbox', { name: 'Workspace address' })
    const group = address.parentElement as HTMLElement
    await expect(group).toHaveClass('sl-input-group')
    await expect(group).toHaveAttribute('data-size', 'md')
    await expect(address).toHaveAttribute('data-grouped')
    await expect(address).toHaveAttribute('data-size', 'md')
    const addons = group.querySelectorAll('.sl-input-group-addon')
    await expect(addons).toHaveLength(2)
    await expect(addons[0]).toHaveAttribute('data-side', 'start')
    await expect(addons[0]).toHaveTextContent('https://')
    await expect(addons[1]).toHaveAttribute('data-side', 'end')
    await expect(addons[1]).toHaveTextContent('.tutn.io')
    // The addons sit before and after the input, in that order.
    await expect(addons[0].nextElementSibling).toBe(address)
    await expect(address.nextElementSibling).toBe(addons[1])
    // An icon addon alone, and no addon at all.
    const email = canvas.getByRole('textbox', { name: 'Email' })
    await expect(email.parentElement?.querySelectorAll('.sl-input-group-addon')).toHaveLength(1)
    await expect(canvas.getByRole('textbox', { name: 'Plain' }).parentElement?.querySelector('.sl-input-group-addon')).toBeNull()
  },
}

// Each size is a step on the control-height scale, and the input inside follows it.
export const Sizes: Story = {
  render: args => <Stack gap={12} style={{ maxWidth: 360 }}>
    {(['sm', 'md', 'lg'] as const).map(size => <InputGroup key={size} {...args} size={size}>
      <Input aria-label={`Size ${size}`} defaultValue={size} />
    </InputGroup>)}
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const input = within(canvasElement).getByRole('textbox', { name: `Size ${size}` })
      const group = input.closest('.sl-input-group') as HTMLElement
      const height = Number.parseFloat(getComputedStyle(group).getPropertyValue(`--sl-control-${size}`))
      await expect(group).toHaveAttribute('data-size', size)
      await expect(input).toHaveAttribute('data-size', size)
      await expect(group.getBoundingClientRect().height).toBe(height)
    }
  },
}

// Focus anywhere inside turns the group's border to the accent.
export const FocusWithin: Story = {
  name: 'Focus within',
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Workspace address' })
    const group = input.closest('.sl-input-group') as HTMLElement
    const accent = tokenColor(group, '--sl-accent')
    await expect(getComputedStyle(group).borderTopColor).not.toBe(accent)
    await userEvent.click(input)
    await expect(input).toHaveFocus()
    await waitFor(() => expect(getComputedStyle(group).borderTopColor).toBe(accent))
    await expect(getComputedStyle(group).outlineStyle).toBe('solid')
  },
}

// A pointer-down on a text addon or the group's padding focuses the input. A
// button in an addon keeps its own click, and takes focus itself.
const copied = fn()
export const ClickToFocus: Story = {
  name: 'Click to focus',
  render: args => <InputGroup {...args} style={{ maxWidth: 360 }}
    trailing={<Button variant="ghost" size="sm" onClick={copied}>Copy</Button>}>
    <Input aria-label="Workspace address" defaultValue="aftur" />
  </InputGroup>,
  play: async ({ canvasElement }) => {
    copied.mockClear()
    const canvas = within(canvasElement)
    const input = canvas.getByRole('textbox', { name: 'Workspace address' })
    const group = input.closest('.sl-input-group') as HTMLElement
    await userEvent.click(group.querySelector('.sl-input-group-addon[data-side="start"]') as HTMLElement)
    await expect(input).toHaveFocus()
    input.blur()
    await userEvent.click(group)
    await expect(input).toHaveFocus()
    const copy = canvas.getByRole('button', { name: 'Copy' })
    await userEvent.click(copy)
    await expect(copy).toHaveFocus()
    await expect(copied).toHaveBeenCalledTimes(1)
  },
}

// Inside an invalid Field the input takes aria-invalid and the error, and the
// group's border turns to the danger colour; the label names the input.
export const InvalidInField: Story = {
  name: 'Invalid in a Field',
  render: args => <Field invalid style={{ maxWidth: 360 }}>
    <Field.Label>Workspace address</Field.Label>
    <InputGroup {...args}><Input defaultValue="Aftur Web" /></InputGroup>
    <Field.Error>Lowercase letters and dashes only.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Workspace address' })
    const group = input.closest('.sl-input-group') as HTMLElement
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveAccessibleDescription('Lowercase letters and dashes only.')
    const danger = tokenColor(group, '--sl-danger')
    await waitFor(() => expect(getComputedStyle(group).borderTopColor).toBe(danger))
    // Focus keeps the danger border, as a lone invalid Input does.
    await userEvent.click(input)
    await waitFor(() => expect(getComputedStyle(group).borderTopColor).toBe(danger))
  },
}

// A disabled input dims the whole group, and a click on an addon leaves it alone.
export const Disabled: Story = {
  render: args => <InputGroup {...args} leading={<MailIcon size={15} />} trailing={undefined} style={{ maxWidth: 360 }}>
    <Input aria-label="Email" defaultValue="nir@tutn.io" disabled />
  </InputGroup>,
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Email' })
    const group = input.closest('.sl-input-group') as HTMLElement
    await expect(input).toBeDisabled()
    await expect(getComputedStyle(group).opacity).toBe(getComputedStyle(group).getPropertyValue('--sl-disabled-opacity').trim())
    await userEvent.click(group.querySelector('.sl-input-group-addon') as HTMLElement)
    await expect(input).not.toHaveFocus()
  },
}

// A read-only input gives the whole group the read-only background, as a lone Input has.
export const ReadOnly: Story = {
  name: 'Read-only',
  render: args => <InputGroup {...args} style={{ maxWidth: 360 }}><Input aria-label="Workspace address" defaultValue="aftur" readOnly /></InputGroup>,
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Workspace address' })
    const group = input.closest('.sl-input-group') as HTMLElement
    await expect(getComputedStyle(group).backgroundColor).toBe(tokenColor(group, '--sl-surface-2'))
    await expect(getComputedStyle(group).opacity).toBe('1')
  },
}

// Under RTL the leading addon sits at the right and the trailing one at the left.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><InputGroup {...args} leading="#" trailing="kg" style={{ maxWidth: 360 }}>
    <Input aria-label="Weight" defaultValue="12" />
  </InputGroup></Slant>,
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Weight' })
    const group = input.closest('.sl-input-group') as HTMLElement
    const start = (group.querySelector('[data-side="start"]') as HTMLElement).getBoundingClientRect()
    const end = (group.querySelector('[data-side="end"]') as HTMLElement).getBoundingClientRect()
    const field = input.getBoundingClientRect()
    await expect(start.left).toBeGreaterThanOrEqual(field.right)
    await expect(end.right).toBeLessThanOrEqual(field.left)
  },
}

// The ref, className, style and other attributes go on the group's div.
const groupRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <InputGroup {...args} ref={groupRef} className="address" style={{ maxWidth: 320 }} data-testid="address">
    <Input aria-label="Workspace address" />
  </InputGroup>,
  play: async ({ canvasElement }) => {
    const group = canvasElement.querySelector('.sl-input-group') as HTMLElement
    await expect(groupRef.current).toBe(group)
    await expect(group).toHaveClass('sl-input-group', 'address')
    await expect(group).toHaveAttribute('data-testid', 'address')
    await expect(group.style.maxWidth).toBe('320px')
  },
}

export const DocsDemo = docsDemo('input-group')
