import type { Meta, StoryObj } from '@storybook/react-vite'
import { FileItem, FileList, Slant, Stack } from '@tutn/slant'
import { expect, fn, userEvent, within } from 'storybook/test'
import { press } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Data/FileList',
  component: FileList,
  subcomponents: { FileItem },
  tags: ['slant'],
  ...slantStory,
  render: () => <FileList>
    <FileItem name="brief.pdf" type="PDF" size="1.2 MB" progress={100} status="done" />
    <FileItem name="screens.zip" type="ZIP" size="24 MB" progress={46} status="uploading" />
    <FileItem name="notes.md" type="MD" size="4 KB" progress={12} status="failed" onRetry={fn()} />
  </FileList>,
} satisfies Meta<typeof FileList>
export default meta
type Story = StoryObj<typeof meta>

export const States: Story = {}

// Progress outside 0–100 is clamped, in the status text and on the bar.
export const ClampedProgress: Story = {
  name: 'Clamped progress',
  render: () => <FileList>
    <FileItem name="over.bin" type="BIN" progress={130} status="uploading" />
    <FileItem name="under.bin" type="BIN" progress={-20} />
    <FileItem name="done.bin" type="BIN" progress={130} />
  </FileList>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const [over, under, done] = canvas.getAllByRole('listitem')
    await expect(over).toHaveTextContent('100%')
    await expect(over).not.toHaveTextContent('130%')
    await expect(canvas.getByRole('progressbar', { name: 'over.bin upload' })).toHaveAttribute('aria-valuenow', '100')
    await expect(under).toHaveTextContent('0%')
    await expect(canvas.getByRole('progressbar', { name: 'under.bin upload' })).toHaveAttribute('aria-valuenow', '0')
    // Without a status, 130 counts as finished.
    await expect(done).toHaveTextContent('Uploaded')
  },
}

// A <Slant messages> root renames the built-in strings: the status, the
// Retry button and the progress bar's name. A prop still wins over them.
export const Messages: Story = {
  render: () => <Slant messages={{ uploaded: 'Sent', retry: 'Try again', upload: name => `Sending ${name}` }}>
    <FileList>
      <FileItem name="brief.pdf" type="PDF" progress={100} />
      <FileItem name="notes.md" type="MD" progress={12} status="failed" onRetry={fn()} />
      <FileItem name="plan.md" type="MD" progress={12} status="failed" onRetry={fn()} retryLabel="Resend" />
    </FileList>
  </Slant>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const [brief] = canvas.getAllByRole('listitem')
    await expect(brief).toHaveTextContent('Sent')
    await expect(brief).not.toHaveTextContent('Uploaded')
    await expect(canvas.getByRole('progressbar', { name: 'Sending brief.pdf' })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    await expect(canvas.getByRole('button', { name: 'Resend' })).toBeInTheDocument()
    await expect(canvas.queryByRole('button', { name: 'Retry' })).toBeNull()
  },
}

// onRemove adds a ghost × at the end of the head row, after Retry, named
// after its file; removeLabel and <Slant messages> rename it. Without
// onRemove there is none.
const removeBrief = fn(), removeNotes = fn()
export const Remove: Story = {
  render: () => <Stack gap={16}>
    <FileList>
      <FileItem name="brief.pdf" type="PDF" size="1.2 MB" progress={100} onRemove={removeBrief} />
      <FileItem name="notes.md" type="MD" progress={12} status="failed" onRetry={fn()} onRemove={removeNotes} removeLabel="Discard the notes" />
      <FileItem name="plan.md" type="MD" progress={40} />
    </FileList>
    <Slant messages={{ removeFile: name => `Drop ${name}` }}>
      <FileList><FileItem name="logo.png" type="PNG" progress={100} onRemove={fn()} /></FileList>
    </Slant>
  </Stack>,
  play: async ({ canvasElement }) => {
    removeBrief.mockClear()
    removeNotes.mockClear()
    const canvas = within(canvasElement)
    const [brief, notes, plan] = canvas.getAllByRole('listitem')
    const remove = within(brief).getByRole('button', { name: 'Remove brief.pdf' })
    await expect(remove).toHaveClass('sl-file-remove')
    await expect(remove).toHaveAttribute('data-variant', 'ghost')
    await expect(remove).toHaveAttribute('data-icon', '')
    await expect(remove).toHaveAttribute('type', 'button')
    await userEvent.click(remove)
    await expect(removeBrief).toHaveBeenCalledTimes(1)
    // By keyboard, from Retry on a failed item: the remove button comes next.
    within(notes).getByRole('button', { name: 'Retry' }).focus()
    await press('{Tab}')
    await expect(within(notes).getByRole('button', { name: 'Discard the notes' })).toHaveFocus()
    await press('{Enter}')
    await expect(removeNotes).toHaveBeenCalledTimes(1)
    // Retry and remove sit together at the end of the row, the name before them.
    const retryBox = within(notes).getByRole('button', { name: 'Retry' }).getBoundingClientRect()
    const removeBox = within(notes).getByRole('button', { name: 'Discard the notes' }).getBoundingClientRect()
    await expect(removeBox.left - retryBox.right).toBeLessThan(12)
    await expect(within(plan).queryByRole('button')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Drop logo.png' })).toBeInTheDocument()
  },
}

export const DocsDemo = docsDemo('file-list')

// The file-item page's demo; removing notes.md hands focus to Reset, which brings it back.
export const FileItemDocsDemo: Story = {
  ...docsDemo('file-item'),
  name: 'File item docs demo',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Remove notes.md' }))
    await expect(canvas.queryByText('notes.md')).toBeNull()
    await expect(canvas.getByRole('button', { name: 'Reset' })).toHaveFocus()
    await userEvent.click(canvas.getByRole('button', { name: 'Reset' }))
    await expect(canvas.getByRole('button', { name: 'Remove notes.md' })).toBeInTheDocument()
  },
}
