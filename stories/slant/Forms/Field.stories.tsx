import { createRef, useState, type ReactNode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Field, Input, Label, Row, Slant, Stack, Switch, Textarea, type FieldProps } from '@tutn/slant'
import { expect, userEvent, within } from 'storybook/test'
// The field internals, for a stand-in group control built the way CheckboxGroup
// and RadioGroup are: the story proves the wiring they rely on.
import { FieldReset, useFieldControl } from '../../../react/src/internal'
import { docsDemo, slantStory } from '../../support/slant'

const descriptionText = 'Lowercase letters, digits and dashes.'
const errorText = 'Use three characters or more.'

// A field whose invalid state and description the play functions switch with
// two buttons, around whichever control the story passes in.
function Toggling({ label, children, ...props }: FieldProps & { label: string; children: ReactNode }) {
  const [invalid, setInvalid] = useState(false)
  const [described, setDescribed] = useState(true)
  return <Stack gap={14}>
    <Field {...props} invalid={invalid}>
      <Field.Label>{label}</Field.Label>
      {children}
      {described && <Field.Description>{descriptionText}</Field.Description>}
      <Field.Error>{errorText}</Field.Error>
    </Field>
    <Row>
      <Button size="sm" onClick={() => setInvalid(value => !value)}>Toggle invalid</Button>
      <Button size="sm" onClick={() => setDescribed(value => !value)}>Toggle description</Button>
    </Row>
  </Stack>
}

// What every control in a Field gets: the label names it through `for`; the
// description, and the error only while the field is invalid, describe it,
// and aria-describedby names only the parts that are mounted.
async function expectWiring(canvasElement: HTMLElement, control: HTMLElement) {
  const canvas = within(canvasElement)
  const label = canvasElement.querySelector('label.sl-field-label') as HTMLLabelElement
  const description = canvas.getByText(descriptionText)
  await expect(control.id).not.toBe('')
  await expect(label).toHaveAttribute('for', control.id)
  await expect(label.control).toBe(control)
  await expect(control).toHaveAttribute('aria-describedby', description.id)
  await expect(control).toHaveAccessibleDescription(descriptionText)
  await expect(control).not.toHaveAttribute('aria-invalid')
  await expect(canvas.queryByText(errorText)).toBeNull()

  await userEvent.click(canvas.getByRole('button', { name: 'Toggle invalid' }))
  const error = canvas.getByText(errorText)
  await expect(error).toHaveClass('sl-field-error')
  await expect(control).toHaveAttribute('aria-invalid', 'true')
  await expect(control).toHaveAttribute('aria-describedby', `${description.id} ${error.id}`)
  await expect(control).toHaveAccessibleDescription(`${descriptionText} ${errorText}`)
  await expect(control.closest('.sl-field')).toHaveAttribute('data-invalid')

  // Without the description, the error alone; valid again, nothing at all.
  await userEvent.click(canvas.getByRole('button', { name: 'Toggle description' }))
  await expect(control).toHaveAttribute('aria-describedby', error.id)
  await userEvent.click(canvas.getByRole('button', { name: 'Toggle invalid' }))
  await expect(canvas.queryByText(errorText)).toBeNull()
  await expect(control).not.toHaveAttribute('aria-describedby')
  await expect(control).not.toHaveAttribute('aria-invalid')
  await expect(control.closest('.sl-field')).not.toHaveAttribute('data-invalid')
  await userEvent.click(canvas.getByRole('button', { name: 'Toggle description' }))
  await expect(control).toHaveAttribute('aria-describedby', canvas.getByText(descriptionText).id)
}

const fieldRef = createRef<HTMLDivElement>()
const labelRef = createRef<HTMLLabelElement>()
const descriptionRef = createRef<HTMLParagraphElement>()
const errorRef = createRef<HTMLParagraphElement>()

const meta = {
  title: 'Slant/Forms/Field',
  component: Field,
  subcomponents: { Label },
  tags: ['slant'],
  ...slantStory,
  args: { orientation: 'vertical', invalid: false, disabled: false, required: false, readOnly: false },
  render: args => <Field {...args} style={{ maxWidth: 360 }}>
    <Field.Label>Workspace</Field.Label>
    <Input placeholder="aftur-web" />
    <Field.Description>{descriptionText}</Field.Description>
    <Field.Error>{errorText}</Field.Error>
  </Field>,
} satisfies Meta<typeof Field>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}
export const Invalid: Story = { args: { invalid: true, required: true } }

// An Input: named by the label, described by the parts that are mounted. A
// click on the label focuses it.
export const InputWiring: Story = {
  name: 'Input wiring',
  render: args => <Toggling {...args} label="Workspace"><Input placeholder="aftur-web" /></Toggling>,
  play: async ({ canvasElement }) => {
    const control = within(canvasElement).getByRole('textbox', { name: 'Workspace' })
    await expectWiring(canvasElement, control)
    await userEvent.click(canvasElement.querySelector('label.sl-field-label') as HTMLElement)
    await expect(control).toHaveFocus()
  },
}

// A Textarea, wired the same way.
export const TextareaWiring: Story = {
  name: 'Textarea wiring',
  render: args => <Toggling {...args} label="Release notes"><Textarea /></Toggling>,
  play: async ({ canvasElement }) => {
    const control = within(canvasElement).getByRole('textbox', { name: 'Release notes' })
    await expect(control.tagName).toBe('TEXTAREA')
    await expectWiring(canvasElement, control)
  },
}

// A Switch is a button, which a <label for> names too; a click on the label flips it.
export const SwitchWiring: Story = {
  name: 'Switch wiring',
  args: { orientation: 'horizontal' },
  render: args => <Toggling {...args} label="Auto-save"><Switch /></Toggling>,
  play: async ({ canvasElement }) => {
    const control = within(canvasElement).getByRole('switch', { name: 'Auto-save' })
    await expectWiring(canvasElement, control)
    await expect(control).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(canvasElement.querySelector('label.sl-field-label') as HTMLElement)
    await expect(control).toHaveAttribute('aria-checked', 'true')
  },
}

// The field's required, disabled and read-only states reach the control; the
// required mark shows on the label but is not part of the name. A state given
// to the control itself wins over the field's.
export const States: Story = {
  render: args => <Stack gap={16} style={{ maxWidth: 360 }}>
    <Field {...args} required><Field.Label>Email</Field.Label><Input type="email" /></Field>
    <Field {...args} required><Field.Label>Bio</Field.Label><Textarea rows={2} /></Field>
    <Field {...args} disabled><Field.Label>Region</Field.Label><Input defaultValue="eu-west" /></Field>
    <Field {...args} disabled><Field.Label>Notes</Field.Label><Textarea rows={2} /></Field>
    <Field {...args} disabled orientation="horizontal"><Field.Label>Sync</Field.Label><Switch /></Field>
    <Field {...args} readOnly><Field.Label>Token</Field.Label><Input mono defaultValue="sk_live_7f2a" /></Field>
    <Field {...args} disabled required><Field.Label>Override</Field.Label><Input disabled={false} required={false} /></Field>
    <Field {...args}><Field.Label>Archived</Field.Label><Input disabled defaultValue="2025 roadmap" /></Field>
    <Field {...args} invalid><Field.Label>Checked elsewhere</Field.Label><Input invalid={false} /><Field.Error>{errorText}</Field.Error></Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const email = canvas.getByRole('textbox', { name: 'Email' })
    await expect(email).toBeRequired()
    const emailLabel = canvasElement.querySelector(`label[for="${email.id}"]`) as HTMLElement
    await expect(emailLabel).toHaveTextContent('Email*')
    await expect(emailLabel.querySelector('.sl-label-required')).toHaveAttribute('aria-hidden', 'true')
    await expect(emailLabel).toHaveAttribute('data-required')
    await expect(canvas.getByRole('textbox', { name: 'Bio' })).toBeRequired()

    await expect(canvas.getByRole('textbox', { name: 'Region' })).toBeDisabled()
    await expect(canvas.getByRole('textbox', { name: 'Notes' })).toBeDisabled()
    const sync = canvas.getByRole('switch', { name: 'Sync' })
    await expect(sync).toBeDisabled()
    await expect(canvasElement.querySelector(`label[for="${sync.id}"]`)).toHaveAttribute('data-disabled')

    const token = canvas.getByRole('textbox', { name: 'Token' })
    await expect(token).toHaveAttribute('readonly')
    await expect(token).not.toBeDisabled()

    // The label dims with the control, not the field: an enabled control in a
    // disabled field keeps a full-strength label, a disabled one in an enabled field dims it.
    const override = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Override' })
    await expect(override).toBeEnabled()
    await expect(override).not.toBeRequired()
    await expect(override.labels?.[0]).not.toHaveAttribute('data-disabled')
    const archived = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Archived' })
    await expect(archived).toBeDisabled()
    await expect(archived.labels?.[0]).toHaveAttribute('data-disabled')
    const elsewhere = canvas.getByRole('textbox', { name: 'Checked elsewhere' })
    await expect(elsewhere).not.toHaveAttribute('aria-invalid')
    // The error shows (the field is invalid) but doesn't describe a control that says it is valid.
    await expect(canvas.getByText(errorText)).toBeVisible()
    await expect(elsewhere).not.toHaveAttribute('aria-describedby')
  },
}

// Own ids. A control's: the field registers it and the label follows it, and
// its own aria-describedby is kept after the field's description. A part's:
// kept too, and the control's aria-describedby (or a group's aria-labelledby)
// names it rather than the generated one.
export const OwnId: Story = {
  name: 'Own id',
  render: args => <Stack gap={16} style={{ maxWidth: 360 }}>
    <Field {...args}>
      <Field.Label>Email</Field.Label>
      <Input id="signup-email" type="email" aria-describedby="email-policy" />
      <Field.Description>{descriptionText}</Field.Description>
    </Field>
    <p id="email-policy">We never share it.</p>
    <Field {...args} orientation="horizontal"><Field.Label>Digest</Field.Label><Switch id="digest-switch" /></Field>
    <Field {...args} invalid>
      <Field.Label id="handle-label">Handle</Field.Label>
      <Input />
      <Field.Description id="handle-help">Shown on your profile.</Field.Description>
      <Field.Error id="handle-error">That handle is taken.</Field.Error>
    </Field>
    <Field {...args}>
      <Field.Label id="plan-label">Plan</Field.Label>
      <TestGroup><Input aria-label="Seats" /></TestGroup>
    </Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const email = canvas.getByRole('textbox', { name: 'Email' })
    await expect(email).toHaveAttribute('id', 'signup-email')
    await expect(canvasElement.querySelector('label[for="signup-email"]')).toHaveTextContent('Email')
    const description = canvas.getByText(descriptionText)
    await expect(email).toHaveAttribute('aria-describedby', `${description.id} email-policy`)
    await expect(email).toHaveAccessibleDescription(`${descriptionText} We never share it.`)
    const digest = canvas.getByRole('switch', { name: 'Digest' })
    await expect(digest).toHaveAttribute('id', 'digest-switch')

    const handle = canvas.getByRole('textbox', { name: 'Handle' })
    await expect(canvas.getByText('Handle')).toHaveAttribute('id', 'handle-label')
    await expect(handle).toHaveAttribute('aria-describedby', 'handle-help handle-error')
    await expect(handle).toHaveAccessibleDescription('Shown on your profile. That handle is taken.')
    await expect(canvas.getByRole('group', { name: 'Plan' })).toHaveAttribute('aria-labelledby', 'plan-label')

    // Every label points at an element that exists, and every description reference resolves.
    for (const label of canvasElement.querySelectorAll('label[for]')) await expect(document.getElementById((label as HTMLLabelElement).htmlFor)).not.toBeNull()
    for (const element of canvasElement.querySelectorAll('[aria-describedby], [aria-labelledby]')) {
      const ids = `${element.getAttribute('aria-describedby') ?? ''} ${element.getAttribute('aria-labelledby') ?? ''}`.trim().split(/\s+/)
      for (const id of ids) await expect(document.getElementById(id)).not.toBeNull()
    }
  },
}

// Horizontal: the label and the control share a row, the control at the
// inline end; the description runs under both.
export const Horizontal: Story = {
  args: { orientation: 'horizontal' },
  render: args => <Field {...args} style={{ maxWidth: 360 }}>
    <Field.Label>Auto-save</Field.Label>
    <Switch defaultChecked />
    <Field.Description>Saves a checkpoint after every agent step.</Field.Description>
  </Field>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const control = canvas.getByRole('switch', { name: 'Auto-save' })
    const label = canvasElement.querySelector('label.sl-field-label') as HTMLElement
    const description = canvas.getByText('Saves a checkpoint after every agent step.')
    await expect(control.closest('.sl-field')).toHaveAttribute('data-orientation', 'horizontal')
    const [l, c, d] = [label, control, description].map(element => element.getBoundingClientRect())
    await expect(c.top < l.bottom && l.top < c.bottom).toBe(true)
    await expect(c.left).toBeGreaterThan(l.right)
    await expect(d.top).toBeGreaterThanOrEqual(Math.max(l.bottom, c.bottom))
    await expect(Math.abs(d.left - l.left)).toBeLessThan(1)
    await expect(d.right).toBeGreaterThan(l.right)
  },
}

// A hint is part of the label, so it is read with the name; an action sits on
// the label's line at the inline end, outside the <label>, so it stays a link.
export const HintAndAction: Story = {
  name: 'Hint and action',
  render: args => <Stack gap={20} style={{ maxWidth: 360 }}>
    <Field {...args}><Field.Label hint="Optional">Display name</Field.Label><Input /></Field>
    <Field {...args} required>
      <Field.Label action={<a href="#reset">Forgot password?</a>}>Password</Field.Label>
      <Input type="password" />
    </Field>
    <Slant dir="rtl">
      <Field {...args}><Field.Label action={<a href="#help">Help</a>}>Region</Field.Label><Input /></Field>
    </Slant>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const name = canvas.getByRole('textbox', { name: 'Display name Optional' })
    const hint = canvas.getByText('Optional')
    await expect(hint).toHaveClass('sl-label-hint')
    await expect(hint.closest('label')).toHaveAttribute('for', name.id)

    // A password input has no role, so it is found by type and checked by name.
    const password = canvasElement.querySelector('input[type="password"]') as HTMLInputElement
    await expect(password).toHaveAccessibleName('Password')
    await expect(password).toBeRequired()
    const label = password.labels?.[0] as HTMLElement
    await expect(label).toHaveClass('sl-field-label')
    const link = canvas.getByRole('link', { name: 'Forgot password?' })
    await expect(label.contains(link)).toBe(false)
    await expect(link.parentElement).toHaveClass('sl-label-action')
    const row = label.parentElement as HTMLElement
    await expect(row).toHaveClass('sl-label-row')
    await expect(row.contains(link)).toBe(true)
    // One line: the action beside the label, flush with the row's inline end.
    const [r, l, a] = [row, label, link.parentElement as HTMLElement].map(element => element.getBoundingClientRect())
    await expect(a.top < l.bottom && l.top < a.bottom).toBe(true)
    await expect(Math.abs(a.right - r.right)).toBeLessThan(1)
    await expect(Math.abs(l.left - r.left)).toBeLessThan(1)

    // Right to left, the action is at the left.
    const help = canvas.getByRole('link', { name: 'Help' })
    const rtlRow = help.closest('.sl-label-row') as HTMLElement
    await expect(Math.abs((help.parentElement as HTMLElement).getBoundingClientRect().left - rtlRow.getBoundingClientRect().left)).toBeLessThan(1)
    await expect(canvas.getByRole('textbox', { name: 'Region' })).toBeInTheDocument()
  },
}

// Label on its own names a control through htmlFor; the required mark is
// visual only, disabled dims it, and the ref and attributes reach the <label>.
const standaloneRef = createRef<HTMLLabelElement>()
export const StandaloneLabel: Story = {
  name: 'Standalone label',
  render: () => <Stack gap={14} style={{ maxWidth: 360 }}>
    <Stack gap={6}>
      <Label ref={standaloneRef} htmlFor="standalone-name" required className="settings-label" data-testid="name-label">Project name</Label>
      <Input id="standalone-name" required />
    </Stack>
    <Stack gap={6}>
      <Label htmlFor="standalone-locked" disabled hint="Set by your admin">Billing email</Label>
      <Input id="standalone-locked" disabled defaultValue="billing@aftur.dev" />
    </Stack>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('textbox', { name: 'Project name' })
    const label = standaloneRef.current as HTMLLabelElement
    await expect(label.tagName).toBe('LABEL')
    await expect(label).toHaveClass('sl-label', 'settings-label')
    await expect(label).toHaveAttribute('data-testid', 'name-label')
    await expect(label).toHaveAttribute('data-required')
    await expect(label.control).toBe(input)
    await expect(label.querySelector('.sl-label-required')).toHaveAttribute('aria-hidden', 'true')
    await expect(label.parentElement).not.toHaveClass('sl-label-row')
    const locked = canvas.getByRole('textbox', { name: 'Billing email Set by your admin' })
    await expect(locked).toBeDisabled()
    await expect(canvasElement.querySelector('label[for="standalone-locked"]')).toHaveAttribute('data-disabled')
  },
}

// A stand-in group control, built as CheckboxGroup and RadioGroup are: it calls
// useFieldControl with `group`, names itself by the field's label through
// aria-labelledby, and renders its items inside FieldReset.
function TestGroup({ 'aria-labelledby': labelledBy, children }: { 'aria-labelledby'?: string; children: ReactNode }) {
  const field = useFieldControl({ 'aria-labelledby': labelledBy }, { group: true })
  // biome-ignore lint/a11y/useSemanticElements: a div with role="group", as CheckboxGroup renders
  return <div role="group" className="test-group" aria-labelledby={field.labelledBy} aria-describedby={field.describedBy}
    data-invalid={field.invalid ? '' : undefined}>
    <FieldReset>{children}</FieldReset>
  </div>
}

// Group mode: the label drops `for` and names the group through
// aria-labelledby; the group takes the description and error; the items
// inside don't take the field's id or descriptions.
export const GroupControl: Story = {
  name: 'Group control',
  args: { invalid: true },
  render: args => <Stack gap={16} style={{ maxWidth: 360 }}>
    <Field {...args}>
      <Field.Label>Notify me</Field.Label>
      <TestGroup>
        <Row><Input aria-label="Email address" /><Input aria-label="Phone number" /></Row>
      </TestGroup>
      <Field.Description>{descriptionText}</Field.Description>
      <Field.Error>{errorText}</Field.Error>
    </Field>
    <span id="group-extra">Weekly</span>
    <Field>
      <Field.Label>Digest</Field.Label>
      <TestGroup aria-labelledby="group-extra"><Input aria-label="Day" /></TestGroup>
    </Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const group = canvas.getByRole('group', { name: 'Notify me' })
    const label = canvas.getByText('Notify me')
    await expect(label.tagName).toBe('LABEL')
    await expect(label).not.toHaveAttribute('for')
    await expect(group).toHaveAttribute('aria-labelledby', label.id)
    await expect(group).toHaveAttribute('aria-describedby', `${canvas.getByText(descriptionText).id} ${canvas.getByText(errorText).id}`)
    await expect(group).toHaveAttribute('data-invalid')
    for (const item of [canvas.getByRole('textbox', { name: 'Email address' }), canvas.getByRole('textbox', { name: 'Phone number' })]) {
      await expect(item).not.toHaveAttribute('id')
      await expect(item).not.toHaveAttribute('aria-describedby')
      await expect(item).not.toHaveAttribute('aria-invalid')
    }
    // The group's own aria-labelledby is joined after the field label's.
    const digest = canvas.getByRole('group', { name: 'Digest Weekly' })
    await expect(digest.getAttribute('aria-labelledby')?.split(' ')).toEqual([canvas.getByText('Digest').id, 'group-extra'])
  },
}

// The refs reach each part's element, and className and attributes go there too.
export const Refs: Story = {
  args: { invalid: true },
  render: args => <Field {...args} ref={fieldRef} className="signup-field" data-testid="field">
    <Field.Label ref={labelRef} className="signup-label">Workspace</Field.Label>
    <Input />
    <Field.Description ref={descriptionRef} className="signup-description">{descriptionText}</Field.Description>
    <Field.Error ref={errorRef} className="signup-error">{errorText}</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    await expect(fieldRef.current).toBe(canvasElement.querySelector('.sl-field'))
    await expect(fieldRef.current).toHaveClass('signup-field')
    await expect(fieldRef.current).toHaveAttribute('data-testid', 'field')
    await expect(labelRef.current).toHaveClass('sl-label', 'sl-field-label', 'signup-label')
    await expect(descriptionRef.current).toHaveClass('sl-field-description', 'signup-description')
    await expect(errorRef.current).toHaveClass('sl-field-error', 'signup-error')
    await expect(errorRef.current?.querySelector('.sl-field-error-mark')).toHaveAttribute('aria-hidden', 'true')
  },
}

export const DocsDemo = docsDemo('field')
