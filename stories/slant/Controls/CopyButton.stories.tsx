import { createRef, useRef, useState, type MouseEvent } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, ButtonGroup, CopyButton, Input, Row, Slant, Stack } from '@tutn/slant'
import { expect, fn, waitFor, within } from 'storybook/test'
import { expectAnnounced } from '../../support/charts'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

type WriteText = (text: string) => Promise<void>

// Swaps in a stub clipboard (or none), before the story renders, and returns
// what puts the browser's own back after it.
function clipboard(write: WriteText | undefined) {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: write ? { writeText: write } : undefined })
  return () => {
    if (original) Object.defineProperty(navigator, 'clipboard', original)
    else Reflect.deleteProperty(navigator, 'clipboard')
  }
}
// The stub every story gets unless it brings its own: a clipboard that takes anything.
let writeText = fn<WriteText>(async () => {})
const accepting = () => {
  writeText = fn<WriteText>(async () => {})
  return clipboard(writeText)
}
const refusing = () => {
  writeText = fn<WriteText>(async () => { throw new DOMException('Denied', 'NotAllowedError') })
  return clipboard(writeText)
}

const runId = 'run_8f2c41d0'

const meta = {
  title: 'Slant/Controls/CopyButton',
  component: CopyButton,
  tags: ['slant'],
  ...slantStory,
  beforeEach: accepting,
  args: { value: runId, onCopied: fn(), onClick: fn() },
} satisfies Meta<typeof CopyButton>
export default meta
type Story = StoryObj<typeof meta>

const button = (canvasElement: HTMLElement, name: string | RegExp = 'Copy') => within(canvasElement).getByRole('button', { name })
const announcer = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')
// The two labels in their order: the resting text, then the copied text.
const labels = (element: HTMLElement) => Array.from(element.querySelectorAll<HTMLElement>('.sl-copy-button-label'))
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const Playground: Story = {}

// The copy icon, then both labels in one cell: "Copy" on show, "Copied"
// hidden from sight and from the name.
export const Anatomy: Story = {
  play: async ({ canvasElement }) => {
    const copy = button(canvasElement)
    await expect(copy).toHaveClass('sl-btn', 'sl-copy-button')
    await expect(copy).toHaveAttribute('type', 'button')
    await expect(copy).not.toHaveAttribute('aria-label')
    await expect(copy).not.toHaveAttribute('aria-disabled')
    await expect(copy.querySelector('svg.sl-copy-button-icon')).toHaveAttribute('aria-hidden', 'true')
    const [rest, done] = labels(copy)
    await expect(rest).toHaveTextContent('Copy')
    await expect(rest).not.toHaveAttribute('aria-hidden')
    await expect(rest).toBeVisible()
    await expect(done).toHaveTextContent('Copied')
    await expect(done).toHaveAttribute('aria-hidden', 'true')
    await expect(getComputedStyle(done).visibility).toBe('hidden')
    // One grid cell for both.
    await expect(rest.getBoundingClientRect().top).toBe(done.getBoundingClientRect().top)
    await expect(rest.getBoundingClientRect().left).toBe(done.getBoundingClientRect().left)
  },
}

// Enter copies the value, keeps focus, says and is named "Copied" for about
// 1.6 seconds, swaps the icon for a check, announces it, and calls onClick
// and onCopied; then it is "Copy" again.
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const copy = button(canvasElement)
    const icon = copy.querySelector('svg')
    copy.focus()
    await press('{Enter}')
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(runId))
    await waitFor(() => expect(copy).toHaveAccessibleName('Copied'))
    await expect(copy).toHaveFocus()
    await expect(copy).toHaveAttribute('data-copied', '')
    await expect(copy.querySelector('svg')).not.toBe(icon)
    const [rest, done] = labels(copy)
    await expect(rest).toHaveAttribute('aria-hidden', 'true')
    await expect(done).not.toHaveAttribute('aria-hidden')
    await expect(done).toBeVisible()
    await expect(args.onClick).toHaveBeenCalledTimes(1)
    await expect(args.onCopied).toHaveBeenCalledWith(runId)
    await expectAnnounced(canvasElement, 'Copied')
    await waitFor(() => expect(copy).toHaveAccessibleName('Copy'), { timeout: 3000 })
    await expect(copy).not.toHaveAttribute('data-copied')

    // Space copies too.
    await press(' ')
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(copy).toHaveAccessibleName('Copied'))
    await expect(args.onCopied).toHaveBeenCalledTimes(2)
  },
}

// A click copies, the same as a key.
export const Pointer: Story = {
  play: async ({ canvasElement, args }) => {
    const copy = button(canvasElement)
    await realClick(copy)
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(runId))
    await waitFor(() => expect(copy).toHaveAccessibleName('Copied'))
    await expect(args.onCopied).toHaveBeenCalledTimes(1)
  },
}

// The button is as wide as the wider label, in both states, so the button
// after it doesn't move.
export const KeepsWidth: Story = {
  name: 'Keeps its width',
  render: args => <Row>
    <CopyButton {...args} copiedChildren="Link copied to the clipboard">Copy link</CopyButton>
    <Button>Next</Button>
  </Row>,
  play: async ({ canvasElement }) => {
    const copy = button(canvasElement, 'Copy link')
    const next = button(canvasElement, 'Next')
    const width = copy.getBoundingClientRect().width
    const left = next.getBoundingClientRect().left
    const [rest, done] = labels(copy)
    await expect(done.getBoundingClientRect().width).toBeGreaterThan(rest.getBoundingClientRect().width)
    await realClick(copy)
    await waitFor(() => expect(copy).toHaveAccessibleName('Link copied to the clipboard'))
    await expect(copy.getBoundingClientRect().width).toBe(width)
    await expect(next.getBoundingClientRect().left).toBe(left)
  },
}

// Icon only: a square button named by `label`, "Copied" while it shows the check.
export const IconOnly: Story = {
  name: 'Icon only',
  args: { iconOnly: true, label: 'Copy run ID', size: 'sm', variant: 'ghost' },
  play: async ({ canvasElement }) => {
    const copy = button(canvasElement, 'Copy run ID')
    await expect(copy).toHaveAttribute('data-icon', '')
    await expect(copy.querySelector('.sl-copy-button-label')).toBeNull()
    const box = copy.getBoundingClientRect()
    await expect(box.width).toBe(box.height)
    await realClick(copy)
    await waitFor(() => expect(copy).toHaveAccessibleName('Copied'))
    await expect(copy.getBoundingClientRect().width).toBe(box.width)
    await waitFor(() => expect(copy).toHaveAccessibleName('Copy run ID'), { timeout: 3000 })
  },
}

// With no label, an icon-only button is named "Copy"; with text, a label
// holding the text names it until it says Copied.
export const Naming: Story = {
  render: args => <Row>
    <CopyButton {...args} iconOnly />
    <CopyButton {...args} label="Copy run ID">Copy</CopyButton>
  </Row>,
  play: async ({ canvasElement }) => {
    await expect(button(canvasElement, 'Copy')).toHaveAttribute('data-icon', '')
    const named = button(canvasElement, 'Copy run ID')
    await realClick(named)
    await waitFor(() => expect(named).toHaveAccessibleName('Copied'))
    await expect(named).not.toHaveAttribute('aria-label')
  },
}

// getValue is read at the moment of the press, and wins over value.
export const GetValue: Story = {
  name: 'getValue',
  render: function Render(args) {
    const prompt = useRef<HTMLInputElement>(null)
    return <Stack gap={10}>
      <Input ref={prompt} aria-label="Prompt" defaultValue="Draft" />
      <CopyButton {...args} getValue={() => prompt.current?.value ?? ''}>Copy prompt</CopyButton>
    </Stack>
  },
  play: async ({ canvasElement, args }) => {
    const prompt = within(canvasElement).getByRole('textbox', { name: 'Prompt' }) as HTMLInputElement
    prompt.focus()
    await press('{End} and final')
    await realClick(button(canvasElement, 'Copy prompt'))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Draft and final'))
    await expect(args.onCopied).toHaveBeenCalledWith('Draft and final')
  },
}

// A value that changes while the button says Copied puts it back to Copy:
// it never claims to have copied what it holds now.
export const ValueChanges: Story = {
  name: 'Value changes',
  render: function Render(args) {
    const [run, setRun] = useState(1)
    return <Row>
      <CopyButton {...args} value={`run_${run}`} />
      <Button onClick={() => setRun(run + 1)}>Next run</Button>
    </Row>
  },
  play: async ({ canvasElement }) => {
    const copy = button(canvasElement)
    await realClick(copy)
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('run_1'))
    await waitFor(() => expect(copy).toHaveAccessibleName('Copied'))
    await realClick(button(canvasElement, 'Next run'))
    await waitFor(() => expect(copy).toHaveAccessibleName('Copy'))
    await expect(copy).not.toHaveAttribute('data-copied')
    await realClick(copy)
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('run_2'))
    await waitFor(() => expect(copy).toHaveAccessibleName('Copied'))
  },
}

// Preventing onClick's default skips the copy.
export const ClickPrevented: Story = {
  name: 'Click prevented',
  args: { onClick: fn((event: MouseEvent) => event.preventDefault()) },
  play: async ({ canvasElement, args }) => {
    const copy = button(canvasElement)
    await realClick(copy)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
    await pause(100)
    await expect(writeText).not.toHaveBeenCalled()
    await expect(copy).toHaveAccessibleName('Copy')
  },
}

// A refused copy changes nothing on the button and says it failed; with a
// fallback, the fallback's text is selected and the announcement says so.
export const Refused: Story = {
  beforeEach: refusing,
  render: function Render(args) {
    const field = useRef<HTMLInputElement>(null)
    return <Stack gap={10}>
      <Input ref={field} readOnly value={runId} aria-label="Run ID" />
      <Row>
        <CopyButton {...args} fallback={field}>Copy with fallback</CopyButton>
        <CopyButton {...args} />
      </Row>
    </Stack>
  },
  play: async ({ canvasElement, args }) => {
    const field = within(canvasElement).getByRole('textbox', { name: 'Run ID' }) as HTMLInputElement
    const plain = button(canvasElement, 'Copy')
    await realClick(plain)
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(runId))
    await waitFor(() => expect(announcer(canvasElement)).toHaveTextContent('Couldn’t copy to the clipboard'))
    await expect(plain).toHaveAccessibleName('Copy')
    await expect(plain).not.toHaveAttribute('data-copied')
    await expect(field).not.toHaveFocus()

    await realClick(button(canvasElement, 'Copy with fallback'))
    await waitFor(() => expect(field).toHaveFocus())
    await expect(field.selectionStart).toBe(0)
    await expect(field.selectionEnd).toBe(runId.length)
    await expectAnnounced(canvasElement, 'The text is selected, so you can copy it yourself.')
    await expect(args.onCopied).not.toHaveBeenCalled()
  },
}

// No clipboard at all (an insecure origin): aria-disabled, focusable, presses
// ignored, and a tooltip, which is also its description, says why.
export const Unavailable: Story = {
  beforeEach: () => clipboard(undefined),
  render: args => <Row style={{ paddingBlockStart: 48 }}>
    <Button>Before</Button>
    <CopyButton {...args} />
  </Row>,
  play: async ({ canvasElement, args }) => {
    const copy = button(canvasElement)
    await waitFor(() => expect(copy).toHaveAttribute('aria-disabled', 'true'))
    await expect(copy).toHaveAccessibleDescription('Copying isn’t available here')
    await expect(copy).not.toBeDisabled()
    button(canvasElement, 'Before').focus()
    await press('{Tab}')
    await expect(copy).toHaveFocus()
    await waitFor(() => expect(within(canvasElement.ownerDocument.body).getByRole('tooltip')).toHaveTextContent('Copying isn’t available here'), { timeout: 2000 })
    await press('{Enter}')
    // Playwright won't click an aria-disabled element; a synthetic click still reaches it.
    copy.click()
    await pause(100)
    await expect(args.onClick).not.toHaveBeenCalled()
    await expect(args.onCopied).not.toHaveBeenCalled()
    await expect(copy).toHaveAccessibleName('Copy')
  },
}

// No clipboard, but a fallback: the button stays pressable, its tooltip and
// description say a press selects the text, and a press (by key or pointer)
// selects the fallback's text and announces it. Nothing is copied.
export const UnavailableWithFallback: Story = {
  name: 'Unavailable, with a fallback',
  beforeEach: () => clipboard(undefined),
  render: function Render(args) {
    const field = useRef<HTMLInputElement>(null)
    return <Stack gap={10} style={{ paddingBlockStart: 48 }}>
      <Input ref={field} readOnly value={runId} aria-label="Run ID" />
      <Row>
        <Button>Before</Button>
        <CopyButton {...args} fallback={field} />
      </Row>
    </Stack>
  },
  play: async ({ canvasElement, args }) => {
    const select = 'Copying isn’t available here. Press to select the text and copy it yourself.'
    const copy = button(canvasElement)
    const field = within(canvasElement).getByRole('textbox', { name: 'Run ID' }) as HTMLInputElement
    await waitFor(() => expect(copy).toHaveAccessibleDescription(select))
    await expect(copy).not.toHaveAttribute('aria-disabled')
    button(canvasElement, 'Before').focus()
    await press('{Tab}')
    await expect(copy).toHaveFocus()
    await waitFor(() => expect(within(canvasElement.ownerDocument.body).getByRole('tooltip')).toHaveTextContent(select), { timeout: 2000 })

    await press('{Enter}')
    await waitFor(() => expect(field).toHaveFocus())
    await expect([field.selectionStart, field.selectionEnd]).toEqual([0, runId.length])
    await expectAnnounced(canvasElement, 'The text is selected, so you can copy it yourself.')
    await expect(args.onClick).toHaveBeenCalledTimes(1)

    field.setSelectionRange(0, 0)
    await realClick(copy)
    await waitFor(() => expect([field.selectionStart, field.selectionEnd]).toEqual([0, runId.length]))
    await expect(field).toHaveFocus()
    await expect(args.onClick).toHaveBeenCalledTimes(2)
    await expect(args.onCopied).not.toHaveBeenCalled()
    await expect(copy).toHaveAccessibleName('Copy')
    await expect(copy).not.toHaveAttribute('data-copied')
  },
}

// The ref, className, style and other attributes reach the button.
const ref = createRef<HTMLButtonElement>()
export const Ref: Story = {
  render: args => <CopyButton {...args} ref={ref} className="run-copy" style={{ minWidth: 120 }} data-testid="copy" />,
  play: async ({ canvasElement }) => {
    const copy = button(canvasElement)
    await expect(ref.current).toBe(copy)
    await expect(copy).toHaveClass('sl-copy-button', 'run-copy')
    await expect(copy).toHaveAttribute('data-testid', 'copy')
    await expect(copy.style.minWidth).toBe('120px')
  },
}

// Each size is a step on the control-height scale, the icon growing with it;
// inside a ButtonGroup it takes the group's size and variant.
export const Sizes: Story = {
  render: args => <Stack gap={12}>
    <Row>
      {(['sm', 'md', 'lg'] as const).map(size => <CopyButton key={size} {...args} size={size} label={`Copy ${size}`} />)}
    </Row>
    <ButtonGroup label="Run" size="sm" variant="ghost">
      <Button>Open</Button>
      <CopyButton {...args} label="Copy in group" />
    </ButtonGroup>
  </Stack>,
  play: async ({ canvasElement }) => {
    const icons = { sm: 14, md: 15, lg: 17 }
    for (const size of ['sm', 'md', 'lg'] as const) {
      const copy = button(canvasElement, `Copy ${size}`)
      const height = Number.parseFloat(getComputedStyle(copy).getPropertyValue(`--sl-control-${size}`))
      await expect(copy.getBoundingClientRect().height).toBe(height)
      await expect(copy.querySelector('svg')).toHaveAttribute('width', String(icons[size]))
    }
    const grouped = button(canvasElement, 'Copy in group')
    await expect(grouped).toHaveAttribute('data-size', 'sm')
    await expect(grouped).toHaveAttribute('data-variant', 'ghost')
    await expect(grouped.querySelector('svg')).toHaveAttribute('width', '14')
  },
}

// Both words come from the root's messages.
export const Messages: Story = {
  render: args => <Slant messages={{ copy: 'Copier', copied: 'Copié' }}><CopyButton {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const copy = button(canvasElement, 'Copier')
    await realClick(copy)
    await waitFor(() => expect(copy).toHaveAccessibleName('Copié'))
  },
}

export const DocsDemo = docsDemo('copy-button')
