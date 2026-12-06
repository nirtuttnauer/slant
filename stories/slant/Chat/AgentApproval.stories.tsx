import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  AgentApproval, Button, CodeBlock, Dialog, Input, Message, Slant, Stack, Thread, type AgentApprovalDecision, type AgentApprovalProps, type SlantProps,
} from '@tutn/slant'
import { expect, fireEvent, fn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const meta = {
  title: 'Slant/Chat/AgentApproval',
  component: AgentApproval,
  tags: ['slant'],
  ...slantStory,
  args: {
    tool: 'Bash', title: 'Run a shell command', reason: 'To run the failing test on its own.', children: 'npm test -- retry.test.ts',
    onValueChange: fn(), style: { maxWidth: 460 },
  },
} satisfies Meta<typeof AgentApproval>
export default meta
type Story = StoryObj<typeof meta>

// The card (a group named by its title), its parts, and the root's live regions.
const cardOf = (canvasElement: HTMLElement, name: string | RegExp = 'Run a shell command') => within(canvasElement).getByRole('group', { name })
const detailOf = (card: HTMLElement) => within(card).getByRole('group', { name: 'Request details' })
const buttonOf = (card: HTMLElement, name: string) => within(card).getByRole('button', { name })
const polite = (canvasElement: HTMLElement) => {
  const region = canvasElement.querySelector('[data-sl-announcer="polite"]')
  if (!region) throw new Error('No announcer')
  return region
}
// Long enough for the announcer's 50ms beat; used only to show nothing was said.
const settle = () => new Promise(resolve => setTimeout(resolve, 150))
// The buttons' names, in DOM order.
const names = (card: HTMLElement) => within(card).queryAllByRole('button').map(button => button.textContent)

// A token's colour as the browser resolves it on the story's Slant root.
function token(canvasElement: HTMLElement, name: string, property: 'color' | 'backgroundColor' = 'color') {
  const root = canvasElement.querySelector('.slant')
  if (!root) throw new Error('No Slant root')
  const probe = document.createElement('span')
  probe.style[property] = `var(${name})`
  root.append(probe)
  const value = getComputedStyle(probe)[property]
  probe.remove()
  return value
}

export const Playground: Story = {}

// While it waits: a strip with a pulsing warning pixel and the waiting line,
// the tool in mono, the title (in `heading`), the reason, the request in its
// own scrollable group, the key hint, and Reject, Allow once and Allow always
// (the last one primary). The root is a group named by the title and
// described by the reason, with data-state="waiting".
export const Anatomy: Story = {
  name: 'Parts while it waits',
  args: { heading: 'h4' },
  play: async ({ canvasElement }) => {
    const card = cardOf(canvasElement)
    await expect(card).toHaveClass('sl-approval')
    await expect(card).toHaveAttribute('data-state', 'waiting')
    await expect(card).not.toHaveAttribute('data-decision')
    await expect(card).not.toHaveAttribute('tabindex')
    await expect(card).toHaveAccessibleDescription('To run the failing test on its own.')

    const strip = card.querySelector<HTMLElement>('.sl-approval-strip')
    await expect(strip).toHaveTextContent('Waiting for your approval')
    await expect(strip?.firstElementChild).toHaveClass('sl-pixel', 'sl-approval-pulse')
    await expect(strip?.firstElementChild).toHaveAttribute('aria-hidden', 'true')
    await expect(strip?.firstElementChild).toHaveAttribute('data-tone', 'warning')
    if (strip?.firstElementChild) await expect(getComputedStyle(strip.firstElementChild).backgroundColor).toBe(token(canvasElement, '--sl-warning', 'backgroundColor'))
    // Text on the soft tone is the theme's text colour, never the tone's.
    if (strip) await expect(getComputedStyle(strip).color).toBe(token(canvasElement, '--sl-text'))

    const tool = card.querySelector<HTMLElement>('.sl-approval-tool')
    await expect(tool).toHaveTextContent('Bash')
    if (tool) await expect(getComputedStyle(tool).fontFamily).toBe(getComputedStyle(card.querySelector('.sl-approval-text') ?? tool).fontFamily)
    await expect(within(card).getByRole('heading', { level: 4, name: 'Run a shell command' })).toHaveClass('sl-approval-title')
    await expect(within(card).getByText('To run the failing test on its own.')).toHaveClass('sl-approval-reason')

    const detail = detailOf(card)
    await expect(detail).toHaveClass('sl-approval-detail')
    await expect(detail).toHaveAttribute('tabindex', '0')
    await expect(detail.querySelector('pre.sl-approval-text')).toHaveTextContent('npm test -- retry.test.ts')

    await expect(within(card).getByText('Enter allows once, Escape rejects')).toHaveClass('sl-approval-keys')
    await expect(names(card)).toEqual(['Reject', 'Allow once', 'Allow always'])
    await expect(buttonOf(card, 'Reject')).toHaveAttribute('data-variant', 'secondary')
    await expect(buttonOf(card, 'Allow once')).toHaveAttribute('data-variant', 'secondary')
    await expect(buttonOf(card, 'Allow always')).toHaveAttribute('data-variant', 'primary')
    await expect(card.querySelector('.sl-approval-status')).toBeNull()
  },
}

// allowAlways={false} leaves two answers, and Allow once (renamed by
// allowLabel) becomes the primary one. Without a tool, reason or request,
// those parts are left out.
export const TwoAnswers: Story = {
  name: 'Two answers and allowLabel',
  args: { tool: undefined, reason: undefined, children: undefined, title: 'Push to main', allowAlways: false, allowLabel: 'Push' },
  play: async ({ canvasElement, args }) => {
    const card = cardOf(canvasElement, 'Push to main')
    await expect(names(card)).toEqual(['Reject', 'Push'])
    await expect(buttonOf(card, 'Push')).toHaveAttribute('data-variant', 'primary')
    await expect(card.querySelector('.sl-approval-tool, .sl-approval-reason, .sl-approval-detail')).toBeNull()
    await expect(card).not.toHaveAttribute('aria-describedby')
    await realClick(buttonOf(card, 'Push'))
    await expect(args.onValueChange).toHaveBeenCalledWith('once')
    await expect(card).toHaveTextContent('Allowed once')
  },
}

// A press answers: the buttons give way to a status line (a mark in the
// decision's tone and its words), the root's state follows, the decision is
// announced politely, and the focus the pressed button held moves to the
// card, which takes tabIndex -1.
export const Pointer: Story = {
  name: 'Pressing an answer',
  render: args => <Stack>
    <AgentApproval {...args} />
    <AgentApproval tool="GitHub" title="Push to main" onValueChange={args.onValueChange} />
    <AgentApproval tool="Files" title="Delete the build folder" onValueChange={args.onValueChange}>rm -rf build/</AgentApproval>
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const region = polite(canvasElement)
    const card = cardOf(canvasElement)
    await realClick(buttonOf(card, 'Allow always'))
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await expect(args.onValueChange).toHaveBeenLastCalledWith('always')
    await expect(card).toHaveAttribute('data-state', 'allowed')
    await expect(card).toHaveAttribute('data-decision', 'always')
    await expect(within(card).queryAllByRole('button')).toHaveLength(0)
    await expect(card.querySelector('.sl-approval-strip')).toBeNull()
    const status = card.querySelector<HTMLElement>('.sl-approval-status')
    await expect(status).toHaveTextContent('Allowed always')
    await expect(status).toHaveAttribute('data-tone', 'success')
    const mark = status?.querySelector<HTMLElement>('.sl-approval-mark')
    await expect(mark).toHaveAttribute('aria-hidden', 'true')
    if (mark) await expect(getComputedStyle(mark).color).toBe(token(canvasElement, '--sl-success'))
    await expect(card).toHaveAttribute('tabindex', '-1')
    await waitFor(() => expect(card).toHaveFocus())
    await waitFor(() => expect(region.textContent).toBe('Allowed always'))
    // The request stays, so the answer can be read against it.
    await expect(detailOf(card)).toHaveTextContent('npm test -- retry.test.ts')

    const push = cardOf(canvasElement, 'Push to main')
    await realClick(buttonOf(push, 'Allow once'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('once')
    await expect(push).toHaveTextContent('Allowed once')
    await waitFor(() => expect(push).toHaveFocus())

    const remove = cardOf(canvasElement, 'Delete the build folder')
    await realClick(buttonOf(remove, 'Reject'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('reject')
    await expect(remove).toHaveAttribute('data-state', 'rejected')
    const rejected = remove.querySelector<HTMLElement>('.sl-approval-status')
    await expect(rejected).toHaveTextContent('Rejected')
    await expect(rejected).toHaveAttribute('data-tone', 'danger')
    await waitFor(() => expect(region.textContent).toBe('Rejected'))
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
  },
}

// With focus in the card but not on a button: Enter allows once and Escape
// rejects, and focus stays where it was. Enter on a button presses that
// button; Escape on one still rejects.
export const Keys: Story = {
  name: 'Enter and Escape',
  render: args => <Stack>
    <AgentApproval {...args} />
    <AgentApproval tool="GitHub" title="Push to main" onValueChange={args.onValueChange}>git push origin main</AgentApproval>
    <AgentApproval tool="Files" title="Delete the build folder" onValueChange={args.onValueChange}>rm -rf build/</AgentApproval>
    <AgentApproval tool="Mail" title="Send the summary" onValueChange={args.onValueChange} />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const card = cardOf(canvasElement)
    const detail = detailOf(card)
    detail.focus()
    await press('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('once')
    await expect(card).toHaveTextContent('Allowed once')
    await expect(detail).toHaveFocus()
    // Answered, the keys do nothing more.
    await press('{Escape}')
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)

    const push = cardOf(canvasElement, 'Push to main')
    detailOf(push).focus()
    await press('{Escape}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('reject')
    await expect(push).toHaveAttribute('data-state', 'rejected')

    const remove = cardOf(canvasElement, 'Delete the build folder')
    buttonOf(remove, 'Reject').focus()
    await press('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('reject')
    await expect(remove).toHaveAttribute('data-state', 'rejected')
    await waitFor(() => expect(remove).toHaveFocus())

    const mail = cardOf(canvasElement, 'Send the summary')
    buttonOf(mail, 'Allow always').focus()
    await press('{Escape}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('reject')
    await expect(mail).toHaveAttribute('data-state', 'rejected')
    await waitFor(() => expect(mail).toHaveFocus())
    await expect(args.onValueChange).toHaveBeenCalledTimes(4)
  },
}

// Enter and Escape answer nothing with a modifier held, while held down, in
// an IME's composition, or in a text field inside the card. A held key is
// still kept from the page (its default prevented), so a Dialog around
// doesn't close on it.
export const KeysIgnored: Story = {
  name: 'Keys it ignores',
  render: args => <Stack>
    <AgentApproval {...args} />
    <AgentApproval title="Rename the branch" onValueChange={args.onValueChange}><Input aria-label="New name" defaultValue="fix/rounding" /></AgentApproval>
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const card = cardOf(canvasElement)
    const detail = detailOf(card)
    detail.focus()
    await press('{Shift>}{Enter}{/Shift}')
    await press('{Control>}{Escape}{/Control}')
    await press('{Alt>}{Enter}{/Alt}')
    await expect(fireEvent.keyDown(detail, { key: 'Enter', repeat: true })).toBe(false)
    await expect(fireEvent.keyDown(detail, { key: 'Enter', isComposing: true })).toBe(true)
    await expect(fireEvent.keyDown(detail, { key: 'Enter', keyCode: 229 })).toBe(true)
    await expect(fireEvent.keyDown(detail, { key: 'a' })).toBe(true)
    await expect(card).toHaveAttribute('data-state', 'waiting')

    const escapes = fn()
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') escapes(event.defaultPrevented) }
    document.addEventListener('keydown', listener)
    try {
      const rename = cardOf(canvasElement, 'Rename the branch')
      const field = within(rename).getByRole('textbox', { name: 'New name' })
      field.focus()
      await press('{Enter}')
      await press('{Escape}')
      await expect(rename).toHaveAttribute('data-state', 'waiting')
      await expect(escapes).toHaveBeenCalledWith(false)
    } finally {
      document.removeEventListener('keydown', listener)
    }
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// A parent that takes the decision, and can ask again.
function Asking(props: AgentApprovalProps) {
  const [decision, setDecision] = useState<AgentApprovalDecision | null>(null)
  return <Stack>
    <AgentApproval {...props} value={decision} onValueChange={next => { props.onValueChange?.(next); setDecision(next) }} />
    <Button onClick={() => setDecision(null)}>Ask again</Button>
  </Stack>
}

// Controlled: `value` alone decides. A card held at null calls onValueChange
// and keeps waiting; one whose parent takes the decision shows it and
// announces it; resetting to null asks again. A controlled card that comes in
// answered says nothing.
export const Controlled: Story = {
  render: args => <Stack>
    <AgentApproval {...args} value={null} />
    <Asking {...args} title="Push to main" />
    <AgentApproval {...args} title="Open a pull request" value="always" />
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const region = polite(canvasElement)
    await settle()
    await expect(region).toBeEmptyDOMElement()
    const answered = cardOf(canvasElement, 'Open a pull request')
    await expect(answered).toHaveAttribute('data-state', 'allowed')
    await expect(answered).toHaveTextContent('Allowed always')

    const held = cardOf(canvasElement)
    await realClick(buttonOf(held, 'Reject'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('reject')
    await expect(held).toHaveAttribute('data-state', 'waiting')
    await expect(names(held)).toEqual(['Reject', 'Allow once', 'Allow always'])
    await settle()
    await expect(region).toBeEmptyDOMElement()

    const push = cardOf(canvasElement, 'Push to main')
    detailOf(push).focus()
    await press('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('once')
    await expect(push).toHaveAttribute('data-state', 'allowed')
    await waitFor(() => expect(region.textContent).toBe('Allowed once'))

    await realClick(within(canvasElement).getByRole('button', { name: 'Ask again' }))
    await expect(push).toHaveAttribute('data-state', 'waiting')
    await expect(push).not.toHaveAttribute('tabindex')
    await realClick(buttonOf(push, 'Allow always'))
    await expect(push).toHaveTextContent('Allowed always')
    await waitFor(() => expect(region.textContent).toBe('Allowed always'))
    await expect(args.onValueChange).toHaveBeenCalledTimes(3)
  },
}

// Uncontrolled, defaultValue starts it answered, and saying so is left out.
export const DefaultValue: Story = {
  name: 'Starts answered',
  args: { defaultValue: 'reject' },
  play: async ({ canvasElement, args }) => {
    const card = cardOf(canvasElement)
    await expect(card).toHaveAttribute('data-state', 'rejected')
    await expect(card).toHaveTextContent('Rejected')
    await expect(within(card).queryAllByRole('button')).toHaveLength(0)
    detailOf(card).focus()
    await press('{Enter}')
    await expect(card).toHaveAttribute('data-state', 'rejected')
    await settle()
    await expect(polite(canvasElement)).toBeEmptyDOMElement()
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

const longCommand = Array.from({ length: 24 }, (_, index) => `echo "step ${index + 1}" && npm run build:part-${index + 1}`).join('\n')

// Past about eight lines the request scrolls by itself, and since the region
// takes focus, the arrow and page keys scroll it.
export const LongRequest: Story = {
  name: 'A long request scrolls',
  args: { children: longCommand },
  play: async ({ canvasElement, args }) => {
    const detail = detailOf(cardOf(canvasElement))
    await expect(detail.scrollHeight).toBeGreaterThan(detail.clientHeight)
    const line = Number.parseFloat(getComputedStyle(detail).fontSize) * 1.65
    await expect(detail.clientHeight).toBeGreaterThan(line * 7)
    await expect(detail.clientHeight).toBeLessThan(line * 10)
    detail.focus()
    await press('{PageDown}')
    await waitFor(() => expect(detail.scrollTop).toBeGreaterThan(0))
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// A CodeBlock as the request: its copy button is a button, so Enter on it copies, not allows.
export const WithCodeBlock: Story = {
  name: 'A CodeBlock as the request',
  args: { children: <CodeBlock language="sh" code="npm test -- retry.test.ts" /> },
  play: async ({ canvasElement, args }) => {
    const card = cardOf(canvasElement)
    const detail = detailOf(card)
    await expect(detail.querySelector('.sl-code')).not.toBeNull()
    await expect(detail.querySelector('.sl-approval-text')).toBeNull()
    within(card).getByRole('button', { name: 'Copy code' }).focus()
    await press('{Enter}')
    await expect(card).toHaveAttribute('data-state', 'waiting')
    detail.querySelector<HTMLElement>('pre')?.focus()
    await press('{Enter}')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('once')
  },
}

// In a conversation: the card inside the assistant's Message, in a Thread.
export const InThread: Story = {
  name: 'Inside a thread',
  render: args => <Thread label="Conversation" maxHeight={420} style={{ maxWidth: 560 }}>
    <Message author="user">The retry test fails on CI. Can you look?</Message>
    <Message author="assistant">
      <Stack gap={8}>
        I’d like to run it on its own first.
        <AgentApproval {...args} style={undefined} />
      </Stack>
    </Message>
  </Thread>,
  play: async ({ canvasElement, args }) => {
    const log = within(canvasElement).getByRole('log', { name: 'Conversation' })
    const card = cardOf(canvasElement)
    await expect(log).toContainElement(card)
    await expect(card.closest('.sl-message')).toHaveAttribute('data-author', 'assistant')
    detailOf(card).focus()
    await press('{Enter}')
    await expect(args.onValueChange).toHaveBeenCalledWith('once')
    await expect(card).toHaveTextContent('Allowed once')
    await waitFor(() => expect(polite(canvasElement).textContent).toBe('Allowed once'))
  },
}

// Inside an open Dialog, Escape rejects and goes no further: the dialog
// stays open. Once answered the card lets Escape through, and the dialog closes.
export const InsideDialog: Story = {
  name: 'Inside a dialog',
  render: args => <Dialog label="Approve the command" defaultOpen>
    <Dialog.Body><AgentApproval {...args} style={undefined} /></Dialog.Body>
  </Dialog>,
  play: async ({ canvasElement, args }) => {
    const dialog = within(canvasElement).getByRole('dialog', { name: 'Approve the command' }) as HTMLDialogElement
    const card = within(dialog).getByRole('group', { name: 'Run a shell command' })
    buttonOf(card, 'Allow once').focus()
    await press('{Escape}')
    await expect(args.onValueChange).toHaveBeenCalledWith('reject')
    await expect(card).toHaveAttribute('data-state', 'rejected')
    await expect(dialog.open).toBe(true)
    await waitFor(() => expect(card).toHaveFocus())
    await press('{Escape}')
    await waitFor(() => expect(dialog.open).toBe(false))
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
  },
}

const words: SlantProps['messages'] = {
  approvalWaiting: 'En attente de votre accord', approvalReject: 'Refuser', approvalAllowOnce: 'Autoriser une fois',
  approvalAllowAlways: 'Toujours autoriser', approvalDecided: decision => ({ reject: 'Refusé', once: 'Autorisé une fois', always: 'Toujours autorisé' })[decision],
  approvalKeys: 'Entrée autorise, Échap refuse', approvalDetail: 'Détails de la demande',
}

// Every string comes from the root's messages; allowLabel still wins for one card.
export const Messages: Story = {
  render: args => <Slant messages={words}><Stack>
    <AgentApproval {...args} title="Lancer une commande" />
    <AgentApproval title="Pousser sur main" allowLabel="Pousser" allowAlways={false} />
  </Stack></Slant>,
  play: async ({ canvasElement }) => {
    const card = cardOf(canvasElement, 'Lancer une commande')
    await expect(card).toHaveTextContent('En attente de votre accord')
    await expect(card).toHaveTextContent('Entrée autorise, Échap refuse')
    await expect(names(card)).toEqual(['Refuser', 'Autoriser une fois', 'Toujours autoriser'])
    await expect(within(card).getByRole('group', { name: 'Détails de la demande' })).toBeInTheDocument()
    await expect(names(cardOf(canvasElement, 'Pousser sur main'))).toEqual(['Refuser', 'Pousser'])
    await realClick(buttonOf(card, 'Toujours autoriser'))
    await expect(card).toHaveTextContent('Toujours autorisé')
  },
}

// Under RTL the strip's pixel sits at the right of its line, the text lines
// up on the right, and the answers run from the right: Reject rightmost.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><AgentApproval {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const card = cardOf(canvasElement)
    await expect(getComputedStyle(card).direction).toBe('rtl')
    const pixel = card.querySelector('.sl-approval-pulse')?.getBoundingClientRect()
    const waiting = card.querySelector('.sl-approval-waiting')?.getBoundingClientRect()
    const title = card.querySelector('.sl-approval-title')?.getBoundingClientRect()
    const body = card.querySelector('.sl-approval-body')?.getBoundingClientRect()
    if (!pixel || !waiting || !title || !body) throw new Error('Missing a part')
    await expect(pixel.left).toBeGreaterThanOrEqual(waiting.right - 1)
    const reject = buttonOf(card, 'Reject').getBoundingClientRect()
    const once = buttonOf(card, 'Allow once').getBoundingClientRect()
    const always = buttonOf(card, 'Allow always').getBoundingClientRect()
    await expect(reject.left).toBeGreaterThan(once.right - 1)
    await expect(once.left).toBeGreaterThan(always.right - 1)
    await expect(always.left).toBeGreaterThanOrEqual(body.left - 1)
    await expect(always.left).toBeLessThan(body.left + body.width / 2)
  },
}

// The ref reaches the root <div>, and className, style and other attributes
// land on it; a caller's aria-describedby joins the reason's.
const approvalRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <>
    <p id="policy">Commands run in the project folder.</p>
    <AgentApproval {...args} ref={approvalRef} id="bash" className="tool-request" data-testid="approval" aria-describedby="policy" style={{ maxWidth: 420 }} />
  </>,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('approval')
    await expect(approvalRef.current).toBe(root)
    await expect(root).toHaveClass('sl-approval', 'tool-request')
    await expect(root).toHaveAttribute('id', 'bash')
    await expect(root).toHaveAttribute('role', 'group')
    await expect(root.style.maxWidth).toBe('420px')
    await expect(root).toHaveAccessibleDescription('To run the failing test on its own. Commands run in the project folder.')
  },
}

export const DocsDemo = docsDemo('agent-approval')
