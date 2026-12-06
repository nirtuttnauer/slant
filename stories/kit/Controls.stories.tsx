import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor, within } from 'storybook/test'
import { press, realClick } from '../support/input'
import { KitPiece, kitDocs } from '../support/kit'

const meta = {
  title: 'TUTN Kit/Controls',
  parameters: {
    docs: { description: { component: 'Buttons, switches, inputs, and notices: the pieces people press and type into. Every one reads only the `--sl-*` tokens, so the **Kit theme** in the toolbar restyles them all.' } },
  },
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

export const ButtonsAndBadges: Story = { name: 'Buttons & badges', render: () => <KitPiece id="buttons" />, parameters: kitDocs('buttons') }
export const AgentStatus: Story = { name: 'Agent status', render: () => <KitPiece id="status" />, parameters: kitDocs('status') }
export const CommandBar: Story = { name: 'Command bar', render: () => <KitPiece id="command" />, parameters: kitDocs('command') }
export const Switches: Story = { render: () => <KitPiece id="switches" />, parameters: kitDocs('switches') }
export const VerificationCode: Story = { name: 'Verification code', render: () => <KitPiece id="code" />, parameters: kitDocs('code') }
export const SegmentedAndSlider: Story = { name: 'Segmented & slider', render: () => <KitPiece id="choices" />, parameters: kitDocs('choices') }
export const Alerts: Story = { render: () => <KitPiece id="alerts" />, parameters: kitDocs('alerts') }
export const Disclosure: Story = { render: () => <KitPiece id="faq" />, parameters: kitDocs('faq') }
export const SignUpForm: Story = { name: 'Sign-up form', render: () => <KitPiece id="sign-up" />, parameters: kitDocs('sign-up') }
export const FilterBar: Story = { name: 'Filter bar', render: () => <KitPiece id="filter-bar" />, parameters: kitDocs('filter-bar') }
export const Schedule: Story = { render: () => <KitPiece id="schedule" />, parameters: kitDocs('schedule') }

// Types over a field's whole text with trusted keys.
async function retype(input: HTMLInputElement | HTMLTextAreaElement, text: string) {
  input.focus()
  input.select()
  await press(text)
}

// Publish on an empty form lists its problems in a summary that takes focus,
// and a link in it moves focus to its field. The slug follows the title; a
// link row's URL is checked; a clean form publishes. Work offline holds the
// saves until it is off again, and a schedule reads back with its zone.
export const EntryEditor: Story = {
  name: 'Entry editor',
  render: () => <KitPiece id="entry-editor" />,
  parameters: kitDocs('entry-editor'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const form = canvas.getByRole('form', { name: 'Edit post' })
    const publish = canvas.getByRole('button', { name: 'Publish' })
    const note = form.querySelector('.rc-entry-note') as HTMLElement
    const status = form.querySelector('.sl-save-status') as HTMLElement
    const title = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Title' })
    const slug = canvas.getByRole<HTMLInputElement>('textbox', { name: 'Slug' })
    const body = canvas.getByRole<HTMLTextAreaElement>('textbox', { name: 'Body' })
    await expect(status).toHaveAttribute('data-state', 'saved')
    await expect(note).toHaveAttribute('role', 'status')

    await realClick(publish)
    const summary = await canvas.findByRole('group', { name: 'There are 3 problems' })
    await waitFor(() => expect(summary).toHaveFocus())
    await expect(within(summary).getAllByRole('link').map(link => link.textContent))
      .toEqual(['Enter a title.', 'Enter a slug, like my-first-post.', 'Write the body of the post.'])
    await expect(title).toHaveAttribute('aria-invalid', 'true')
    await expect(title).toHaveAccessibleDescription('Enter a title.')

    await realClick(within(summary).getByRole('link', { name: 'Enter a title.' }))
    await waitFor(() => expect(title).toHaveFocus())
    await press('Hello World')
    await expect(slug).toHaveValue('hello-world')
    await waitFor(() => expect(title).not.toHaveAttribute('aria-invalid', 'true'))
    await expect(status).toHaveAttribute('data-state', 'unsaved')
    await realClick(body)
    await press('The first post.')

    await realClick(canvas.getByRole('button', { name: 'Add link' }))
    const label = await canvas.findByRole<HTMLInputElement>('textbox', { name: 'Label 1' })
    await waitFor(() => expect(label).toHaveFocus())
    await press('Site{Tab}tutn.io')
    const url = canvas.getByRole<HTMLInputElement>('textbox', { name: 'URL 1' })
    await expect(url).toHaveValue('tutn.io')
    await expect(canvas.getByRole('group', { name: 'Site' })).toBeInTheDocument()

    await realClick(publish)
    const again = await canvas.findByRole('group', { name: 'There is a problem' })
    await waitFor(() => expect(again).toHaveFocus())
    const fix = 'Enter a URL for Site that starts with https://.'
    await expect(within(again).getAllByRole('link').map(link => link.textContent)).toEqual([fix])
    await expect(url).toHaveAttribute('aria-invalid', 'true')
    await expect(url).toHaveAccessibleDescription(fix)
    await realClick(within(again).getByRole('link', { name: fix }))
    await waitFor(() => expect(url).toHaveFocus())
    await retype(url, 'https://tutn.io')

    await realClick(publish)
    await waitFor(() => expect(note).toHaveTextContent('Published.'))
    await expect(canvas.queryByRole('group', { name: /problem/ })).toBeNull()
    await expect(status).toHaveAttribute('data-state', 'saved')

    // Offline: an edit is held, with Retry; back online, it saves.
    const offline = canvas.getByRole('switch', { name: 'Work offline' })
    await realClick(offline)
    await realClick(body)
    await press(' More.')
    await waitFor(() => expect(status).toHaveAttribute('data-state', 'offline'))
    await expect(within(status).getByRole('button', { name: 'Retry' })).toBeVisible()
    await expect(note).toHaveTextContent('')
    await realClick(offline)
    await waitFor(() => expect(status).toHaveAttribute('data-state', 'saved'), { timeout: 3000 })

    // Scheduled: the time is required, then read back with the reader's zone.
    // The native radio is hidden under its mark: press its label, as a person would.
    const scheduled = canvas.getByRole('radio', { name: 'Schedule' })
    await realClick(scheduled.closest('label') as HTMLElement)
    await waitFor(() => expect(scheduled).toBeChecked())
    await realClick(publish)
    const missing = await canvas.findByRole('group', { name: 'There is a problem' })
    await waitFor(() => expect(missing).toHaveFocus())
    await realClick(within(missing).getByRole('link', { name: 'Choose a date and a time to publish on.' }))
    const picker = canvas.getByRole('group', { name: 'Publish on' })
    const date = within(picker).getByRole<HTMLInputElement>('textbox', { name: 'Date' })
    await waitFor(() => expect(date).toHaveFocus())
    const year = new Date().getFullYear() + 1
    // Tab commits the typed date (Enter would publish the form), then past the
    // calendar button to the hour.
    await press(`11/3/${year}{Tab}{Tab}900a`)
    await expect(date).toHaveValue(`11/03/${year}`)
    await realClick(publish)
    const at = new Date(year, 10, 3, 9, 0)
    const day = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(at)
    const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(at)
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    await waitFor(() => expect(note).toHaveTextContent(`Scheduled for ${day} at ${time} (${zone}).`, { normalizeWhitespace: false }))
  },
}
