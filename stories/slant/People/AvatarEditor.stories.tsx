import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { AvatarEditor, Slant, type AvatarCustomization } from '@tutn/slant'
import { expect, fireEvent, fn, userEvent, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// ada@tutn.io is seeded as a yellow buddy with the pixel face, no accent and no
// accessory. The controlled stories start from `seeded`, a pink buddy with the calm face.
const seed = 'ada@tutn.io'
const seeded: AvatarCustomization = { version: 1, color: { kind: 'palette', id: 'pink' }, face: 'idle', accent: 'none', accessory: 'none' }
const dressed: AvatarCustomization = { version: 1, color: { kind: 'palette', id: 'night' }, face: 'wink', accent: 'blush', accessory: 'cap' }

// Called with every value an editor reports.
const onValueChange = fn()

const radiogroup = (canvas: HTMLElement, name: string) => within(canvas).getByRole('radiogroup', { name })
const radio = (canvas: HTMLElement, group: string, name: string) => within(radiogroup(canvas, group)).getByRole('radio', { name })
const previewFill = (canvas: HTMLElement) => canvas.querySelector('.sl-avatar-editor-stage .sl-buddy-body')?.getAttribute('fill')

function Controlled({ initial = seeded, locked = false }: { initial?: AvatarCustomization; locked?: boolean }) {
  const [value, setValue] = useState(initial)
  return <AvatarEditor seed={seed} name="Ada K." value={value}
    onValueChange={next => { if (!locked) setValue(next); onValueChange(next) }} />
}

const meta = {
  title: 'Slant/People/AvatarEditor',
  component: AvatarEditor,
  tags: ['slant'],
  ...slantStory,
  args: { seed, name: 'Ada K.', onValueChange },
  beforeEach: () => { onValueChange.mockClear() },
} satisfies Meta<typeof AvatarEditor>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

// Four radio groups, each named by its visible heading, with one radio per
// choice, starting from the seeded buddy; the name sits under the preview.
export const Groups: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('group', { name: 'Avatar' })).toBeInTheDocument()
    const counts = { Colour: 10, Expression: 8, Accent: 5, Accessory: 5 }
    for (const [group, count] of Object.entries(counts)) {
      const radios = within(radiogroup(canvasElement, group)).getAllByRole('radio')
      await expect(radios).toHaveLength(count)
      // One tab stop per group: its checked radio.
      await expect(radios.filter(item => item.tabIndex === 0)).toEqual(radios.filter(item => item.getAttribute('aria-checked') === 'true'))
    }
    await expect(radio(canvasElement, 'Colour', 'Yellow')).toBeChecked()
    await expect(radio(canvasElement, 'Expression', 'Pixel')).toBeChecked()
    await expect(radio(canvasElement, 'Accent', 'None')).toBeChecked()
    await expect(radio(canvasElement, 'Accessory', 'None')).toBeChecked()
    await expect(within(canvasElement).getByText('Ada K.')).toBeVisible()
    await expect(previewFill(canvasElement)).toBe('#F2C14E')
  },
}

// In every group the arrows move and select (selection follows focus) and
// wrap; Home and End jump to the ends. Each step reports the whole value.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    radio(canvasElement, 'Expression', 'Calm').focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(radio(canvasElement, 'Expression', 'Happy')).toBeChecked()
    await expect(radio(canvasElement, 'Expression', 'Happy')).toHaveFocus()
    await expect(onValueChange).toHaveBeenLastCalledWith({ ...seeded, face: 'happy' })
    await userEvent.keyboard('{End}')
    await expect(radio(canvasElement, 'Expression', 'Surprised')).toBeChecked()
    await userEvent.keyboard('{Home}')
    await expect(radio(canvasElement, 'Expression', 'Calm')).toHaveFocus()
    await expect(onValueChange).toHaveBeenLastCalledWith(seeded)

    radio(canvasElement, 'Colour', 'Pink').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(radio(canvasElement, 'Colour', 'Night')).toBeChecked()
    await expect(radio(canvasElement, 'Colour', 'Night')).toHaveFocus()
    await expect(onValueChange).toHaveBeenLastCalledWith({ ...seeded, color: { kind: 'palette', id: 'night' } })
    await expect(previewFill(canvasElement)).toBe('#3B3D48')

    radio(canvasElement, 'Accent', 'None').focus()
    await userEvent.keyboard('{ArrowDown}')
    await expect(radio(canvasElement, 'Accent', 'Blush')).toBeChecked()
    radio(canvasElement, 'Accessory', 'None').focus()
    await userEvent.keyboard('{ArrowUp}')
    await expect(radio(canvasElement, 'Accessory', 'Beanie')).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith({ version: 1, color: { kind: 'palette', id: 'night' }, face: 'idle', accent: 'blush', accessory: 'beanie' })
  },
}

// Under RTL, Left and Right swap: Right steps back, Left steps on.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Controlled /></Slant>,
  play: async ({ canvasElement }) => {
    radio(canvasElement, 'Expression', 'Calm').focus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect(radio(canvasElement, 'Expression', 'Happy')).toBeChecked()
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.keyboard('{ArrowRight}')
    await expect(radio(canvasElement, 'Expression', 'Surprised')).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith({ ...seeded, face: 'surprised' })
  },
}

// A click reports the whole customization with one field changed; clicking
// the checked option again reports nothing.
export const Payloads: Story = {
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    await userEvent.click(radio(canvasElement, 'Accessory', 'Glasses'))
    await expect(onValueChange).toHaveBeenLastCalledWith({ ...seeded, accessory: 'glasses' })
    await userEvent.click(radio(canvasElement, 'Colour', 'Teal'))
    await expect(onValueChange).toHaveBeenLastCalledWith({ ...seeded, accessory: 'glasses', color: { kind: 'palette', id: 'teal' } })
    await expect(previewFill(canvasElement)).toBe('#5CC8B0')
    await userEvent.click(radio(canvasElement, 'Accent', 'Freckles'))
    await expect(onValueChange).toHaveBeenLastCalledWith({ version: 1, color: { kind: 'palette', id: 'teal' }, face: 'idle', accent: 'freckles', accessory: 'glasses' })
    await expect(onValueChange).toHaveBeenCalledTimes(3)
    await userEvent.click(radio(canvasElement, 'Accent', 'Freckles'))
    await expect(onValueChange).toHaveBeenCalledTimes(3)
  },
}

// The hex field keeps an incomplete colour to itself (marked invalid once you
// leave it), commits a full #RRGGBB as a custom colour, which leaves no swatch
// checked; a swatch then replaces whatever was typed.
export const HexDraft: Story = {
  name: 'Hex draft',
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    const hex = within(canvasElement).getByRole('textbox', { name: 'Hex colour' })
    await expect(hex).toHaveValue('#F197AC')
    await userEvent.clear(hex)
    await userEvent.type(hex, '#12')
    await expect(hex).toHaveValue('#12')
    await expect(hex).not.toHaveAttribute('aria-invalid')
    await expect(onValueChange).not.toHaveBeenCalled()
    await userEvent.tab()
    await expect(hex).toHaveAttribute('aria-invalid', 'true')
    await expect(hex).toHaveValue('#12')
    await expect(radio(canvasElement, 'Colour', 'Pink')).toBeChecked()

    await userEvent.type(hex, '3456')
    await expect(onValueChange).toHaveBeenCalledTimes(1)
    await expect(onValueChange).toHaveBeenLastCalledWith({ ...seeded, color: { kind: 'custom', fill: '#123456' } })
    await expect(hex).toHaveValue('#123456')
    await expect(previewFill(canvasElement)).toBe('#123456')
    const swatches = within(radiogroup(canvasElement, 'Colour')).getAllByRole('radio')
    await expect(swatches.filter(swatch => swatch.getAttribute('aria-checked') === 'true')).toEqual([])
    await expect(swatches.filter(swatch => swatch.tabIndex === 0)).toEqual([radio(canvasElement, 'Colour', 'Pink')])
    await expect(canvasElement.querySelector('.sl-avatar-editor-custom')).toHaveAttribute('data-active')

    // Escape puts back the committed colour; a swatch replaces a draft.
    await userEvent.type(hex, '{Backspace}{Backspace}')
    await expect(hex).toHaveValue('#1234')
    await userEvent.keyboard('{Escape}')
    await expect(hex).toHaveValue('#123456')
    await userEvent.type(hex, '{Backspace}')
    await userEvent.click(radio(canvasElement, 'Colour', 'Teal'))
    await expect(hex).toHaveValue('#5CC8B0')
    await expect(onValueChange).toHaveBeenLastCalledWith({ ...seeded, color: { kind: 'palette', id: 'teal' } })
  },
}

// The native colour picker commits a custom colour straight away, and the hex field follows it.
export const ColourInput: Story = {
  name: 'Colour input',
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    const picker = within(canvasElement).getByLabelText('Custom colour') as HTMLInputElement
    await expect(picker).toHaveAttribute('type', 'color')
    await expect(picker).toHaveValue('#f197ac')
    await fireEvent.input(picker, { target: { value: '#336699' } })
    await expect(onValueChange).toHaveBeenLastCalledWith({ ...seeded, color: { kind: 'custom', fill: '#336699' } })
    await expect(within(canvasElement).getByRole('textbox', { name: 'Hex colour' })).toHaveValue('#336699')
    await expect(previewFill(canvasElement)).toBe('#336699')
    await expect(radio(canvasElement, 'Colour', 'Pink')).not.toBeChecked()
  },
}

// Randomize picks every field from Math.random (stubbed here to its top end:
// the last of each table) and replaces the value.
export const Randomize: Story = {
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Randomize' })
    const random = Math.random
    Math.random = () => 0.999
    try {
      await userEvent.click(button)
    } finally {
      Math.random = random
    }
    await expect(onValueChange).toHaveBeenLastCalledWith({ version: 1, color: { kind: 'palette', id: 'night' }, face: 'surprised', accent: 'shade', accessory: 'beanie' })
    await expect(radio(canvasElement, 'Colour', 'Night')).toBeChecked()
    await expect(radio(canvasElement, 'Expression', 'Surprised')).toBeChecked()
    await expect(radio(canvasElement, 'Accent', 'Shade')).toBeChecked()
    await expect(radio(canvasElement, 'Accessory', 'Beanie')).toBeChecked()
  },
}

// Uncontrolled: no `value`, so the editor keeps its own, from `defaultValue`
// or the seeded buddy. Controlled: the value stays the prop until the parent changes it.
export const Uncontrolled: Story = {
  render: () => <AvatarEditor seed={seed} name="Ada K." defaultValue={dressed} onValueChange={onValueChange} />,
  play: async ({ canvasElement }) => {
    await expect(radio(canvasElement, 'Colour', 'Night')).toBeChecked()
    await expect(radio(canvasElement, 'Expression', 'Wink')).toBeChecked()
    await expect(radio(canvasElement, 'Accent', 'Blush')).toBeChecked()
    await expect(radio(canvasElement, 'Accessory', 'Cap')).toBeChecked()
    await userEvent.click(radio(canvasElement, 'Accessory', 'Headphones'))
    await expect(radio(canvasElement, 'Accessory', 'Headphones')).toBeChecked()
    await expect(onValueChange).toHaveBeenLastCalledWith({ ...dressed, accessory: 'headphones' })
  },
}

export const Locked: Story = {
  name: 'Controlled, change refused',
  render: () => <Controlled initial={dressed} locked />,
  play: async ({ canvasElement }) => {
    await userEvent.click(radio(canvasElement, 'Expression', 'Happy'))
    await expect(onValueChange).toHaveBeenLastCalledWith({ ...dressed, face: 'happy' })
    await expect(radio(canvasElement, 'Expression', 'Wink')).toBeChecked()
    await expect(radio(canvasElement, 'Expression', 'Happy')).not.toBeChecked()
  },
}

// A <Slant messages> root renames the headings, options and Randomize.
export const Messages: Story = {
  render: () => <Slant messages={{ buddyColor: 'Couleur', buddyRandomize: 'Au hasard', buddyFaces: { idle: 'Calme', happy: 'Joyeux', sleepy: 'Endormi', glance: 'Regard', wink: 'Clin d’œil', dots: 'Points', pixel: 'Pixel', surprised: 'Surpris' } }}>
    <AvatarEditor seed={seed} defaultValue={seeded} />
  </Slant>,
  play: async ({ canvasElement }) => {
    await expect(radiogroup(canvasElement, 'Couleur')).toBeInTheDocument()
    await expect(radio(canvasElement, 'Expression', 'Calme')).toBeChecked()
    await expect(within(canvasElement).getByRole('button', { name: 'Au hasard' })).toBeInTheDocument()
  },
}

// The ref reaches the root, and className and other attributes land on it.
const editorRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: () => <AvatarEditor ref={editorRef} seed={seed} className="profile-editor" data-testid="editor" previewSize={120} />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByRole('group', { name: 'Avatar' })
    await expect(editorRef.current).toBe(root)
    await expect(root).toHaveClass('sl-avatar-editor', 'profile-editor')
    await expect(root).toHaveAttribute('data-testid', 'editor')
    await expect(root.querySelector('.sl-avatar-editor-stage .sl-buddy')).toHaveAttribute('width', '120')
  },
}

export const DocsDemo = docsDemo('avatar-editor')
