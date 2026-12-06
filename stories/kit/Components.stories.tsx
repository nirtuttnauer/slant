import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor, within } from 'storybook/test'
import { press, realClick } from '../support/input'
import { KitPiece, kitDocs } from '../support/kit'

const meta = {
  title: 'TUTN Kit/Components',
  parameters: {
    docs: { description: { component: 'Larger, composed pieces: tabs, menus, a calendar, a chat thread. Each follows its WAI-ARIA pattern, with the keys listed under the story.' } },
  },
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

// Long enough for a model's thinking time, or a command's run.
const slow = { timeout: 5000 }
// A real click on a choice lands on its card, the <label>: the native input inside is hidden.
const pick = (input: HTMLElement) => realClick(input.closest('label') ?? input)

export const Tabs: Story = { render: () => <KitPiece id="tabs" />, parameters: kitDocs('tabs') }
export const Presence: Story = { render: () => <KitPiece id="presence" />, parameters: kitDocs('presence') }
export const DateRange: Story = { name: 'Date range', render: () => <KitPiece id="calendar" />, parameters: kitDocs('calendar') }
export const Assistant: Story = { render: () => <KitPiece id="assistant" />, parameters: kitDocs('assistant') }

// `/test` with an `@` mention: the menus pick the command and a chip, the
// answer names the mention and asks two questions, the answers sent (one in
// the reader's own words) shape a command it asks to run, and Allow once
// runs it as a task whose subtasks finish.
export const AssistantAsks: Story = {
  name: 'Assistant: questions, then a command',
  render: () => <KitPiece id="assistant" />,
  parameters: kitDocs('assistant'),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const page = within(canvasElement.ownerDocument.body)
    const field = canvas.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message' })
    await realClick(field)
    await press('/te')
    await waitFor(() => expect(page.getByRole('listbox', { name: 'Commands' })).toHaveTextContent('/test'))
    await press('{Enter}')
    await waitFor(() => expect(field.value).toBe('/test '))
    await press('@gr')
    await waitFor(() => expect(page.getByRole('listbox', { name: 'People and files' })).toHaveTextContent('Grace Hopper'))
    await press('{Enter}')
    await waitFor(() => expect(field.value).toBe('/test @Grace Hopper '))
    await press('{Enter}')
    await waitFor(() => expect(field.value).toBe(''))

    // The questions: the recommended choice starts chosen; the second must be answered.
    const form = await waitFor(() => canvas.getByRole('form', { name: 'Before I start' }), slow)
    await expect(form.closest('.sl-message')).toHaveTextContent('I looped in Grace Hopper. Before I run anything, two questions:')
    const scope = within(form).getByRole('radiogroup', { name: 'Which tests should I run?' })
    await expect(within(scope).getByRole('radio', { name: 'Only the changed files Recommended' })).toBeChecked()
    await realClick(within(form).getByRole('button', { name: 'Send answers' }))
    await expect(form).toHaveTextContent('Choose an answer.')
    await pick(within(form).getByRole('radio', { name: 'Try a fix and run it again' }))
    await pick(within(scope).getByRole('radio', { name: 'Other' }))
    const other = await waitFor(() => within(form).getByRole('textbox', { name: 'Other' }))
    await waitFor(() => expect(other).toHaveFocus())
    await press('retry.test.ts{Enter}')
    await waitFor(() => expect(form).toHaveTextContent('Answers sent'))

    // The answer follows what was sent, and asks to run it.
    const card = await waitFor(() => canvas.getByRole('group', { name: 'Run the tests' }), slow)
    await expect(card.closest('.sl-message')).toHaveTextContent('Got it: retry.test.ts. If one fails, I’ll try a fix and run it again.')
    await expect(within(card).getByRole('group', { name: 'Request details' })).toHaveTextContent('npm test -- retry.test.ts')
    await realClick(within(card).getByRole('button', { name: 'Allow once' }))
    await expect(card).toHaveTextContent('Allowed once')

    // Allowed, it runs as a task, and its subtasks finish after a moment.
    const task = await waitFor(() => {
      const found = card.closest('.sl-message')?.querySelector<HTMLElement>('.sl-task')
      if (!found) throw new Error('No task yet')
      return found
    })
    await expect(task).toHaveAttribute('data-status', 'running')
    await expect(within(task).getByRole('button', { name: 'Subtasks, 3 of 5 done' })).toHaveAttribute('aria-expanded', 'true')
    await waitFor(() => expect(task).toHaveAttribute('data-status', 'done'), slow)
    await expect(within(task).getByRole('button', { name: 'Subtasks, 5 of 5 done' })).toBeInTheDocument()
    await expect(task.closest('.sl-message')).toHaveTextContent('All green, so there was nothing to fix.')
    await expect(canvas.getByText('Online')).toBeInTheDocument()
  },
}

export const SortableTable: Story = { name: 'Sortable table', render: () => <KitPiece id="table" />, parameters: kitDocs('table') }
export const Toasts: Story = { render: () => <KitPiece id="toasts" />, parameters: kitDocs('toasts') }
export const Menu: Story = { render: () => <KitPiece id="menu" />, parameters: kitDocs('menu') }
export const ProgressSteps: Story = { name: 'Progress steps', render: () => <KitPiece id="stepper" />, parameters: kitDocs('stepper') }
export const FileBrowser: Story = { name: 'File browser', render: () => <KitPiece id="file-browser" />, parameters: kitDocs('file-browser') }
export const BuddyEditor: Story = { name: 'Buddy editor', render: () => <KitPiece id="buddy-editor" />, parameters: kitDocs('buddy-editor') }
export const LoadingStates: Story = { name: 'Loading and empty states', render: () => <KitPiece id="loading-states" />, parameters: kitDocs('loading-states') }
export const Editor: Story = { render: () => <KitPiece id="editor" />, parameters: kitDocs('editor') }
export const BeforeAfter: Story = { name: 'Before / after', render: () => <KitPiece id="before-after" />, parameters: kitDocs('before-after') }
export const CodeReview: Story = { name: 'Code review', render: () => <KitPiece id="code-review" />, parameters: kitDocs('code-review') }
export const AppShell: Story = { name: 'App shell', render: () => <KitPiece id="app-shell" />, parameters: kitDocs('app-shell') }
