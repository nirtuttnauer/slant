import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field, Slant, ThemeSelector, themes, type ThemeId, type ThemeSelectorProps } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

function Controlled(props: ThemeSelectorProps) {
  const [value, setValue] = useState<ThemeId | undefined>(props.value)
  return <ThemeSelector {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }} />
}

const swatchOf = (radio: HTMLElement) => radio.closest('.sl-theme-option')?.querySelector('.sl-theme-swatch') as HTMLElement
const optionOf = (radio: HTMLElement) => radio.closest('.sl-theme-option') as HTMLElement
const token = (element: Element, name: string) => getComputedStyle(element).getPropertyValue(name).trim()
// '#9db4ff' as a computed colour: 'rgb(157, 180, 255)'.
const rgb = (hex: string) => {
  const value = Number.parseInt(hex.slice(1), 16)
  return `rgb(${value >> 16}, ${(value >> 8) & 255}, ${value & 255})`
}

const meta = {
  title: 'Slant/Forms/ThemeSelector',
  component: ThemeSelector,
  tags: ['slant'],
  ...slantStory,
  args: { value: 'sage', onValueChange: fn() },
  render: args => <Controlled {...args} />,
} satisfies Meta<typeof ThemeSelector>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Small: Story = { args: { size: 'sm' } }

// Native radios: a click chooses, Tab reaches the chosen theme, and the arrow
// keys move the choice. Each radio is named by its theme.
export const ArrowKeys: Story = {
  name: 'Arrow keys',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('radiogroup', { name: 'Theme' })
    const radios = within(group).getAllByRole('radio')
    await expect(radios.map(radio => radio.getAttribute('value'))).toEqual(['sage', 'moon', 'ember', 'paper'])
    const moon = canvas.getByRole('radio', { name: 'Moon' })
    await expect(canvas.getByRole('radio', { name: 'Sage' })).toBeChecked()
    // The option is what a reader clicks; the radio inside it is visually hidden.
    await userEvent.click(optionOf(moon))
    await expect(moon).toBeChecked()
    await expect(optionOf(moon)).toHaveAttribute('data-checked')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('moon')
    await userEvent.keyboard('{ArrowRight}')
    const ember = canvas.getByRole('radio', { name: 'Ember' })
    await expect(ember).toBeChecked()
    await expect(ember).toHaveFocus()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('ember')
    await userEvent.keyboard('{ArrowLeft}')
    await expect(moon).toBeChecked()
    await expect(optionOf(ember)).not.toHaveAttribute('data-checked')
  },
}

// Each swatch is a nested `.slant[data-theme]`, so it computes its own theme's
// tokens; the ring around the chosen one is the selector's accent.
export const SwatchTokens: Story = {
  name: 'Swatch tokens',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const backgrounds = themes.map(theme => token(swatchOf(canvas.getByRole('radio', { name: theme.name })), '--sl-bg'))
    await expect(new Set(backgrounds).size).toBe(themes.length)
    await expect(backgrounds).toEqual(themes.map(theme => theme.bg))
    const sage = swatchOf(canvas.getByRole('radio', { name: 'Sage' }))
    const paper = swatchOf(canvas.getByRole('radio', { name: 'Paper' }))
    await expect(sage).toHaveAttribute('aria-hidden', 'true')
    await expect(getComputedStyle(sage).backgroundColor).not.toBe(getComputedStyle(paper).backgroundColor)
    // Chosen, Moon's swatch is ringed in the selector's accent, not its own.
    const selector = canvas.getByRole('radiogroup')
    const moon = canvas.getByRole('radio', { name: 'Moon' })
    await userEvent.click(swatchOf(moon))
    await expect(token(swatchOf(moon), '--sl-accent')).toBe('#9db4ff')
    // After the border's short transition.
    await waitFor(() => expect(getComputedStyle(swatchOf(moon)).borderTopColor).toBe(rgb(token(selector, '--sl-accent'))))
  },
}

// Uncontrolled, it starts on the nearest root's theme; defaultValue wins.
export const DefaultFromRoot: Story = {
  name: 'Default from the root',
  render: args => <Slant theme="ember" style={{ display: 'grid', gap: 16, padding: 16, background: 'var(--sl-bg)' }}>
    <ThemeSelector label="Inherited" onValueChange={args.onValueChange} />
    <ThemeSelector label="Given" defaultValue="moon" />
  </Slant>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const inherited = within(canvas.getByRole('radiogroup', { name: 'Inherited' }))
    await expect(inherited.getByRole('radio', { name: 'Ember' })).toBeChecked()
    await expect(within(canvas.getByRole('radiogroup', { name: 'Given' })).getByRole('radio', { name: 'Moon' })).toBeChecked()
    await userEvent.click(optionOf(inherited.getByRole('radio', { name: 'Paper' })))
    await expect(inherited.getByRole('radio', { name: 'Paper' })).toBeChecked()
    await expect(args.onValueChange).toHaveBeenLastCalledWith('paper')
  },
}

// With a name the radios submit the chosen id, in their form or the one
// `form` names; disabled, nothing is submitted and nothing can be chosen.
export const FormValue: Story = {
  name: 'Form value',
  render: () => <>
    <form id="theme-form"><ThemeSelector name="theme" defaultValue="paper" /></form>
    <ThemeSelector label="Outside" name="outside" form="theme-form" defaultValue="moon" />
    <ThemeSelector label="Locked" name="locked" disabled />
  </>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const data = () => new FormData(canvasElement.querySelector('form') as HTMLFormElement)
    await expect(data().get('theme')).toBe('paper')
    await expect(data().get('outside')).toBe('moon')
    await userEvent.click(optionOf(within(canvas.getByRole('radiogroup', { name: 'Theme' })).getByRole('radio', { name: 'Sage' })))
    await expect(data().get('theme')).toBe('sage')
    const locked = canvas.getByRole('radiogroup', { name: 'Locked' })
    await expect(locked).toHaveAttribute('aria-disabled', 'true')
    for (const radio of within(locked).getAllByRole('radio')) await expect(radio).toBeDisabled()
  },
}

// In a Field the field's label names the group (and has no `for`), the
// description and error describe it, and the radios don't take the field's id.
export const InAField: Story = {
  name: 'In a Field',
  render: args => <Field invalid required>
    <Field.Label>Workspace theme</Field.Label>
    <Controlled {...args} />
    <Field.Description>Everyone in the workspace sees it.</Field.Description>
    <Field.Error>Pick a theme.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Workspace theme' })
    await expect(group).toHaveAccessibleDescription('Everyone in the workspace sees it. Pick a theme.')
    await expect(group).toHaveAttribute('aria-invalid', 'true')
    await expect(group).toHaveAttribute('aria-required', 'true')
    await expect(canvasElement.querySelector('label.sl-field-label')).not.toHaveAttribute('for')
    for (const radio of within(group).getAllByRole('radio')) await expect(radio).not.toHaveAttribute('id')
  },
}

// A Field's disabled state reaches every radio.
export const DisabledField: Story = {
  name: 'Disabled in a Field',
  render: args => <Field disabled><Field.Label>Theme</Field.Label><Controlled {...args} /></Field>,
  play: async ({ canvasElement }) => {
    for (const radio of within(canvasElement).getAllByRole('radio')) await expect(radio).toBeDisabled()
  },
}

// `themes` narrows the choice; the grid has a column per theme.
export const SomeThemes: Story = {
  name: 'Some themes',
  args: { themes: themes.filter(theme => theme.dark), label: 'Dark theme' },
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Dark theme' })
    await expect(within(group).getAllByRole('radio')).toHaveLength(3)
    await expect(getComputedStyle(group).gridTemplateColumns.split(' ')).toHaveLength(3)
  },
}

// The ref and attributes reach the radiogroup; style merges with its own.
const selectorRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <ThemeSelector {...args} value={undefined} ref={selectorRef} className="settings-themes" style={{ maxWidth: 300 }} data-testid="themes" />,
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('radiogroup', { name: 'Theme' })
    await expect(selectorRef.current).toBe(group)
    await expect(group).toHaveClass('sl-theme-selector', 'settings-themes')
    await expect(group).toHaveAttribute('data-testid', 'themes')
    await expect(group.style.maxWidth).toBe('300px')
    await expect(group.style.getPropertyValue('--sl-theme-selector-count')).toBe('4')
  },
}

export const DocsDemo = docsDemo('theme-selector')
