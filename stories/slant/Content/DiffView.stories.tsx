import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, DiffView, PlusIcon, Slant, Stack, Textarea, type DiffHunk, type DiffLine, type DiffViewLayout } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { expectAnnounced } from '../../support/charts'
import { inVitest, press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const before = `import { plural } from './plural'

const units = [
  { name: 'day', seconds: 86400 },
  { name: 'hour', seconds: 3600 },
  { name: 'minute', seconds: 60 },
]

/* Rounds down to the largest unit
   that fits, in whole units. */
export function formatDuration(seconds: number) {
  for (const unit of units) {
    if (seconds >= unit.seconds) {
      const count = Math.floor(seconds / unit.seconds)
      return \`\${count} \${plural(unit.name, count)}\`
    }
  }
  return 'just now'
}

export function formatAgo(seconds: number) {
  return \`\${formatDuration(seconds)} ago\`
}

export const version = 1
export const beta = true
`
const after = `import { plural } from './plural'

const units = [
  { name: 'week', seconds: 604800 },
  { name: 'day', seconds: 86400 },
  { name: 'hour', seconds: 3600 },
  { name: 'minute', seconds: 60 },
]

/* Rounds down to the largest unit
   that fits, in whole units. */
export function formatDuration(seconds: number) {
  for (const unit of units) {
    if (seconds >= unit.seconds) {
      const count = Math.round(seconds / unit.seconds)
      return \`\${count} \${plural(unit.name, count)}\`
    }
  }
  return 'now'
}

export function formatAgo(seconds: number) {
  return \`\${formatDuration(seconds)} ago\`
}

export const version = 2
`
// The line list diffLines makes of the two (30 lines): index 3 is added; 14
// and 15 change one word; 19 and 20 drop one; 27 to 29 replace two lines with
// one. With three lines of context, 7 to 10 fold. Four change blocks.
const oldLines = before.trimEnd().split('\n')
const newLines = after.trimEnd().split('\n')
const blockFirsts = [3, 14, 19, 27]
const shownIndexes = [0, 1, 2, 3, 4, 5, 6, ...Array.from({ length: 19 }, (_, at) => 11 + at)]

// A patch's hunks, the lines unnumbered: lines 1–2 and 6–11 left out between them.
const patch: DiffHunk[] = [
  { oldStart: 3, oldLines: 3, newStart: 3, newLines: 4, lines: [
    { type: 'context', text: '## Setup' },
    { type: 'add', text: 'Install Node 22.' },
    { type: 'context', text: '' },
    { type: 'context', text: 'Run npm i.' },
  ] },
  { oldStart: 12, oldLines: 2, newStart: 13, newLines: 2, lines: [
    { type: 'remove', text: 'Ship on Fridays.' },
    { type: 'add', text: 'Ship on Thursdays.' },
    { type: 'context', text: 'Then tag the release.' },
  ] },
]

const meta = {
  title: 'Slant/Content/DiffView',
  component: DiffView,
  tags: ['slant'],
  ...slantStory,
  args: { before, after, language: 'ts', title: 'src/format.ts', onLayoutChange: fn() },
} satisfies Meta<typeof DiffView>
export default meta
type Story = StoryObj<typeof meta>

const root = (scope: Element, testId?: string) => {
  const element = testId ? within(scope as HTMLElement).getByTestId(testId) : scope.querySelector<HTMLElement>('.sl-diff')
  if (!element) throw new Error('No diff view')
  return element
}
const bodyOf = (view: Element) => {
  const element = view.querySelector<HTMLElement>('.sl-diff-body')
  if (!element) throw new Error('No body')
  return element
}
const lineRows = (view: Element) => Array.from(view.querySelectorAll<HTMLElement>('.sl-diff-line'))
const lineRow = (view: Element, index: number) => {
  const element = view.querySelector<HTMLElement>(`.sl-diff-line[data-index="${index}"]`)
  if (!element) throw new Error(`No row for line ${index}`)
  return element
}
const indexes = (view: Element) => lineRows(view).map(row => Number(row.dataset.index))
// A code cell's text as shown: without the hidden "Added" or "Removed".
const codeText = (cell: Element | null) => Array.from(cell?.childNodes ?? [])
  .filter(node => !(node instanceof HTMLElement && node.classList.contains('sl-diff-said'))).map(node => node.textContent).join('')
const said = (cell: Element | null) => cell?.querySelector('.sl-diff-said')?.textContent ?? null
const marks = (row: Element) => Array.from(row.querySelectorAll('.sl-diff-mark'), mark => mark.textContent)
const tokens = (row: Element, kind: string) => Array.from(row.querySelectorAll(`.sl-code-token[data-token="${kind}"]`), token => token.textContent)
const rect = (element: Element) => element.getBoundingClientRect()
const button = (scope: Element, name: string | RegExp) => within(scope as HTMLElement).getByRole('button', { name })

// Unified from two texts: the bar (title, totals, previous and next), then a
// focusable region named by the title, left to right, one row per shown line:
// old number, new number and sign (all hidden from screen readers), then the
// code, a changed line led by a hidden "Added" or "Removed".
export const Unified: Story = {
  play: async ({ canvasElement }) => {
    const view = root(canvasElement)
    await expect(view).toHaveAttribute('data-layout', 'unified')
    await expect(view.querySelector('.sl-diff-title')).toHaveTextContent('src/format.ts')
    const body = bodyOf(view)
    await expect(within(canvasElement).getByRole('region', { name: 'src/format.ts' })).toBe(body)
    await expect(body).toHaveAttribute('tabindex', '0')
    await expect(body).toHaveAttribute('dir', 'ltr')

    await expect(indexes(view)).toEqual(shownIndexes)
    const added = lineRow(view, 3)
    await expect(added).toHaveAttribute('data-type', 'add')
    await expect(added).toHaveAttribute('tabindex', '-1')
    const [oldNumber, newNumber] = Array.from(added.querySelectorAll('.sl-diff-number'))
    await expect(oldNumber).toHaveTextContent(/^$/)
    await expect(newNumber).toHaveTextContent(/^4$/)
    await expect(oldNumber).toHaveAttribute('aria-hidden', 'true')
    await expect(added.querySelector('.sl-diff-sign')).toHaveTextContent('+')
    await expect(added.querySelector('.sl-diff-sign')).toHaveAttribute('aria-hidden', 'true')
    await expect(said(added.querySelector('.sl-diff-code'))).toBe('Added')
    await expect(added.querySelector('.sl-diff-said')).toHaveClass('sl-sr')
    await expect(codeText(added.querySelector('.sl-diff-code'))).toBe(newLines[3])
    await expect(getComputedStyle(oldNumber).userSelect).toBe('none')

    const removed = lineRow(view, 14)
    await expect(removed).toHaveAttribute('data-type', 'remove')
    await expect(Array.from(removed.querySelectorAll('.sl-diff-number'), cell => cell.textContent)).toEqual(['14', ''])
    await expect(removed.querySelector('.sl-diff-sign')).toHaveTextContent('−')
    await expect(said(removed.querySelector('.sl-diff-code'))).toBe('Removed')
    await expect(codeText(removed.querySelector('.sl-diff-code'))).toBe(oldLines[13])

    const unchanged = lineRow(view, 0)
    await expect(unchanged).toHaveAttribute('data-type', 'context')
    await expect(Array.from(unchanged.querySelectorAll('.sl-diff-number'), cell => cell.textContent)).toEqual(['1', '1'])
    await expect(said(unchanged.querySelector('.sl-diff-code'))).toBeNull()

    // Each run of changed lines is one block, a stop for previous/next.
    const blocks = Array.from(view.querySelectorAll<HTMLElement>('.sl-diff-block'))
    await expect(blocks.map(block => block.dataset.block)).toEqual(['0', '1', '2', '3'])
    await expect(blocks.map(block => Array.from(block.querySelectorAll<HTMLElement>('.sl-diff-line'), row => Number(row.dataset.index))))
      .toEqual([[3], [14, 15], [19, 20], [27, 28, 29]])
    await expect(view.querySelector('[data-current]')).toBeNull()

    // A tinted line: the success and danger soft backgrounds.
    await expect(getComputedStyle(added).backgroundColor).not.toBe(getComputedStyle(unchanged).backgroundColor)
    await expect(getComputedStyle(removed).backgroundColor).not.toBe(getComputedStyle(added).backgroundColor)
  },
}

// Split: the old side beside the new, as two equal halves. A change block
// pairs its removed and added lines by position, padding the shorter side; an
// unchanged line shows on both, its old copy hidden from screen readers.
export const Split: Story = {
  args: { layout: 'split' },
  play: async ({ canvasElement }) => {
    const view = root(canvasElement)
    await expect(view).toHaveAttribute('data-layout', 'split')
    await expect(view.querySelector('.sl-diff-sign')).toBeNull()

    const unchanged = lineRow(view, 0)
    await expect(unchanged).toHaveAttribute('data-split', '')
    const [left, right] = Array.from(unchanged.querySelectorAll<HTMLElement>('.sl-diff-side'))
    await expect(left).toHaveAttribute('data-side', 'old')
    await expect(right).toHaveAttribute('data-side', 'new')
    await expect(codeText(left.querySelector('.sl-diff-code'))).toBe(oldLines[0])
    await expect(codeText(right.querySelector('.sl-diff-code'))).toBe(newLines[0])
    await expect(left.querySelector('.sl-diff-code')).toHaveAttribute('aria-hidden', 'true')
    await expect(right.querySelector('.sl-diff-code')).not.toHaveAttribute('aria-hidden')
    await expect(left.querySelector('.sl-diff-number')).toHaveTextContent('1')
    await expect(Math.abs(rect(left).width - rect(right).width)).toBeLessThan(1.5)

    // An added line alone: the old side empty.
    const added = Array.from(lineRow(view, 3).querySelectorAll<HTMLElement>('.sl-diff-side'))
    await expect(added[0]).toHaveAttribute('data-empty', '')
    await expect(added[1]).toHaveAttribute('data-type', 'add')
    await expect(said(added[1].querySelector('.sl-diff-code'))).toBe('Added')

    // A changed line, paired across.
    const changed = Array.from(lineRow(view, 14).querySelectorAll<HTMLElement>('.sl-diff-side'))
    await expect(changed.map(side => side.dataset.type)).toEqual(['remove', 'add'])
    await expect(changed.map(side => codeText(side.querySelector('.sl-diff-code')))).toEqual([oldLines[13], newLines[14]])
    await expect(changed.map(side => side.querySelector('.sl-diff-number')?.textContent)).toEqual(['14', '15'])

    // Two removed lines and one added: the second row's new side is padding.
    const block = view.querySelector('[data-block="3"]')
    if (!block) throw new Error('No last block')
    const pairs = Array.from(block.querySelectorAll<HTMLElement>('.sl-diff-line'))
    await expect(pairs).toHaveLength(2)
    await expect(Array.from(pairs[0].querySelectorAll('.sl-diff-code'), codeText)).toEqual(['export const version = 1', 'export const version = 2'])
    await expect(codeText(pairs[1].querySelector('[data-side="old"] .sl-diff-code'))).toBe('export const beta = true')
    await expect(pairs[1].querySelector('[data-side="new"]')).toHaveAttribute('data-empty', '')
    // Every row's halves line up with every other row's.
    await expect(Math.abs(rect(pairs[1].querySelector('[data-side="new"]') as Element).left - rect(right).left)).toBeLessThan(1)
  },
}

// The words that changed inside a changed line are <mark>s on a stronger tint;
// wordMarks={false} leaves the lines whole.
export const WordMarks: Story = {
  name: 'Word marks',
  render: args => <Stack gap={12}>
    <DiffView {...args} data-testid="marked" />
    <DiffView {...args} wordMarks={false} label="src/format.ts without word marks" data-testid="plain" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const view = root(canvasElement, 'marked')
    await expect(marks(lineRow(view, 14))).toEqual(['floor'])
    await expect(marks(lineRow(view, 15))).toEqual(['round'])
    await expect(marks(lineRow(view, 19))).toEqual(['just '])
    await expect(marks(lineRow(view, 20))).toEqual([])
    await expect(marks(lineRow(view, 27))).toEqual(['1'])
    await expect(marks(lineRow(view, 28))).toEqual([])
    await expect(marks(lineRow(view, 29))).toEqual(['2'])
    const mark = lineRow(view, 15).querySelector('.sl-diff-mark')
    if (!mark) throw new Error('No mark')
    await expect(mark.tagName).toBe('MARK')
    await expect(getComputedStyle(mark).backgroundColor).not.toBe(getComputedStyle(lineRow(view, 15)).backgroundColor)
    await expect(getComputedStyle(mark).color).toBe(getComputedStyle(lineRow(view, 15)).color)
    // Marks don't change the text.
    await expect(codeText(lineRow(view, 15).querySelector('.sl-diff-code'))).toBe(newLines[14])
    await expect(root(canvasElement, 'plain').querySelector('.sl-diff-mark')).toBeNull()
  },
}

// Each text is highlighted whole, so a block comment over two lines is a
// comment on both, and a template literal stays a string; word marks cut
// through the runs, so the changed word inside a string keeps its colour.
// Hunks alone are highlighted a line at a time; highlight={false} is plain.
export const Highlighting: Story = {
  render: args => <Stack gap={12}>
    <DiffView {...args} context={10} data-testid="whole" />
    <DiffView hunks={[{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 1, lines: [
      { type: 'remove', text: 'const limit = 10' }, { type: 'add', text: 'const limit = 20' },
    ] }]} language="ts" label="Limit" data-testid="hunks" />
    <DiffView {...args} highlight={false} label="src/format.ts, plain" data-testid="off" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const view = root(canvasElement, 'whole')
    // context 10 joins every change into one hunk: nothing folds.
    await expect(view.querySelector('.sl-diff-fold')).toBeNull()
    await expect(tokens(lineRow(view, 9), 'comment')).toEqual([oldLines[8]])
    await expect(tokens(lineRow(view, 10), 'comment')).toEqual([oldLines[9]])
    await expect(tokens(lineRow(view, 16), 'string')).toEqual([newLines[15].trim().replace(/^return /, '')])
    await expect(tokens(lineRow(view, 0), 'keyword')).toEqual(['import', 'from'])

    // The string 'just now' split at its mark: the quote, the marked word, the rest.
    const removed = lineRow(view, 19)
    await expect(tokens(removed, 'keyword')).toEqual(['return'])
    await expect(tokens(removed, 'string')).toEqual(["'", 'just ', "now'"])
    await expect(removed.querySelector('.sl-diff-mark .sl-code-token')).toHaveAttribute('data-token', 'string')
    await expect(removed.querySelector('.sl-diff-mark .sl-code-token')).toHaveTextContent('just')
    // A number token inside a mark.
    await expect(lineRow(view, 27).querySelector('.sl-diff-mark .sl-code-token')).toHaveAttribute('data-token', 'number')

    const hunks = root(canvasElement, 'hunks')
    await expect(tokens(lineRow(hunks, 0), 'keyword')).toEqual(['const'])
    await expect(tokens(lineRow(hunks, 1), 'number')).toEqual(['20'])

    await expect(root(canvasElement, 'off').querySelector('.sl-code-token')).toBeNull()
    await expect(codeText(lineRow(root(canvasElement, 'off'), 16).querySelector('.sl-diff-code'))).toBe(newLines[15])
  },
}

// Hunks already cut: shown as they are, numbered from their starts, and the
// lines between them (and before the first) counted from the numbers as
// plain text, not buttons.
export const Hunks: Story = {
  name: 'Hunks with counted gaps',
  args: { before: undefined, after: undefined, language: undefined, title: undefined, hunks: patch, label: 'Changes to notes.md' },
  play: async ({ canvasElement }) => {
    const view = root(canvasElement)
    await expect(within(canvasElement).getByRole('region', { name: 'Changes to notes.md' })).toBe(bodyOf(view))
    await expect(view.querySelector('.sl-diff-title')).toBeNull()
    const gaps = Array.from(view.querySelectorAll('.sl-diff-gap'), gap => gap.textContent)
    await expect(gaps).toEqual(['2 unchanged lines', '6 unchanged lines'])
    await expect(view.querySelector('.sl-diff-fold')).toBeNull()
    await expect(view.querySelector('.sl-diff-gap button')).toBeNull()
    await expect(indexes(view)).toEqual([0, 1, 2, 3, 4, 5, 6])
    const numbers = (index: number) => Array.from(lineRow(view, index).querySelectorAll('.sl-diff-number'), cell => cell.textContent)
    await expect(numbers(0)).toEqual(['3', '3'])
    await expect(numbers(1)).toEqual(['', '4'])
    await expect(numbers(3)).toEqual(['5', '6'])
    await expect(numbers(4)).toEqual(['12', ''])
    await expect(numbers(5)).toEqual(['', '13'])
    await expect(numbers(6)).toEqual(['13', '14'])
    // The gaps sit before their hunks.
    const order = Array.from(view.querySelectorAll('.sl-diff-rows > *, .sl-diff-block > *'), element => element.className.split(' ')[0])
    await expect(order[0]).toBe('sl-diff-gap')
    await expect(view.querySelector('.sl-diff-stats .sl-sr')).toHaveTextContent('2 lines added, 1 removed')
    await expect(Array.from(view.querySelectorAll('.sl-diff-block'))).toHaveLength(2)
  },
}

// A fold holds an unchanged run outside the context. A click, Enter or Space
// shows its lines in place, focus moving to the first of them; a line with
// content under it is never folded away.
export const Folding: Story = {
  name: 'Folding and expanding',
  args: { context: 1 },
  play: async ({ canvasElement }) => {
    const view = root(canvasElement)
    // context 1: lines 0–1, 5–12, 17 and 22–25 fold.
    const folds = () => Array.from(view.querySelectorAll<HTMLButtonElement>('.sl-diff-fold'), fold => fold.textContent)
    await expect(folds()).toEqual(['Show 2 unchanged lines', 'Show 8 unchanged lines', 'Show 1 unchanged line', 'Show 4 unchanged lines'])
    await expect(view.querySelector('.sl-diff-fold')?.tagName).toBe('BUTTON')
    await expect(view.querySelector('.sl-diff-fold')).toHaveAttribute('type', 'button')
    await expect(indexes(view)).not.toContain(0)

    await realClick(button(view, 'Show 2 unchanged lines'))
    await waitFor(() => expect(lineRow(view, 0)).toHaveFocus())
    await expect(indexes(view).slice(0, 2)).toEqual([0, 1])
    await expect(folds()).toHaveLength(3)

    button(view, 'Show 8 unchanged lines').focus()
    await press('{Enter}')
    await waitFor(() => expect(lineRow(view, 5)).toHaveFocus())
    await expect(indexes(view)).toEqual(expect.arrayContaining([5, 6, 7, 8, 9, 10, 11, 12]))

    button(view, 'Show 1 unchanged line').focus()
    await press(' ')
    await waitFor(() => expect(lineRow(view, 17)).toHaveFocus())
    await expect(folds()).toEqual(['Show 4 unchanged lines'])
    // Opened lines are ordinary rows, with their own numbers.
    await expect(Array.from(lineRow(view, 17).querySelectorAll('.sl-diff-number'), cell => cell.textContent)).toEqual(['16', '17'])
  },
}

export const KeptOutOfFolds: Story = {
  name: 'Lines with content stay out of folds',
  args: { renderLineAfter: (_line: DiffLine, index: number) => index === 9 && <span>Why “down”?</span> },
  play: async ({ canvasElement }) => {
    const view = root(canvasElement)
    // The fold over 7–10 splits around line 9, which shows with its note.
    await expect(Array.from(view.querySelectorAll('.sl-diff-fold'), fold => fold.textContent)).toEqual(['Show 2 unchanged lines', 'Show 1 unchanged line'])
    await expect(lineRow(view, 9)).toBeVisible()
    const note = view.querySelector('.sl-diff-after[data-index="9"]')
    await expect(note).toHaveTextContent('Why “down”?')
    await expect(lineRow(view, 9).nextElementSibling).toBe(note)
  },
}

// The totals are aria-hidden +N and −M in success and danger, read as one
// hidden sentence; stats={false} drops them.
export const Stats: Story = {
  name: 'Stats text',
  render: args => <Stack gap={12}>
    <DiffView {...args} data-testid="stats" />
    <DiffView {...args} stats={false} label="src/format.ts without totals" data-testid="none" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const stats = root(canvasElement, 'stats').querySelector('.sl-diff-stats')
    if (!stats) throw new Error('No stats')
    await expect(stats.querySelector('.sl-sr')).toHaveTextContent('4 lines added, 4 removed')
    const shownStats = Array.from(stats.querySelectorAll<HTMLElement>('.sl-diff-stat'))
    await expect(shownStats.map(stat => stat.textContent)).toEqual(['+4', '−4'])
    for (const stat of shownStats) await expect(stat).toHaveAttribute('aria-hidden', 'true')
    await expect(getComputedStyle(shownStats[0]).color).not.toBe(getComputedStyle(shownStats[1]).color)
    await expect(root(canvasElement, 'none').querySelector('.sl-diff-stats')).toBeNull()
  },
}

// Previous and next change in the bar: each moves to a block, focuses its
// first row, marks it current and says which it is; each disables at its end.
export const Navigation: Story = {
  name: 'Previous and next buttons',
  render: args => <Stack gap={12}>
    <DiffView {...args} maxHeight={200} data-testid="nav" />
    <DiffView {...args} navigation={false} label="src/format.ts without change buttons" data-testid="none" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const view = root(canvasElement, 'nav')
    const previous = button(view, 'Previous change')
    const next = button(view, 'Next change')
    await expect(previous).toBeDisabled()
    await expect(next).toBeEnabled()
    const current = () => view.querySelector<HTMLElement>('[data-current]')?.dataset.block

    for (const [at, first] of blockFirsts.entries()) {
      await realClick(next)
      await waitFor(() => expect(lineRow(view, first)).toHaveFocus())
      await waitFor(() => expect(current()).toBe(String(at)))
      await expectAnnounced(canvasElement, `Change ${at + 1} of 4`)
    }
    await expect(next).toBeDisabled()
    await expect(previous).toBeEnabled()
    // The current block is scrolled into the capped body.
    const body = bodyOf(view)
    await expect(rect(lineRow(view, 27)).top).toBeGreaterThanOrEqual(rect(body).top - 1)
    await expect(rect(lineRow(view, 27)).bottom).toBeLessThanOrEqual(rect(body).bottom + 1)

    previous.focus()
    await press('{Enter}')
    await waitFor(() => expect(lineRow(view, 19)).toHaveFocus())
    await waitFor(() => expect(current()).toBe('2'))
    await expectAnnounced(canvasElement, 'Change 3 of 4')
    await expect(next).toBeEnabled()

    await expect(within(root(canvasElement, 'none')).queryByRole('button', { name: 'Next change' })).toBeNull()
  },
}

// Alt+↓ and Alt+↑ in the body: from the current change, or from the line
// holding focus. At either end they do nothing. Inside a textarea under a
// line they are the textarea's.
export const AltArrowKeys: Story = {
  name: 'Alt+Arrow keys',
  args: {
    renderLineAfter: (_line: DiffLine, index: number) => index === 16 && <Textarea aria-label="Comment on line 16" rows={2} />,
  },
  play: async ({ canvasElement }) => {
    const view = root(canvasElement)
    const current = () => view.querySelector<HTMLElement>('[data-current]')?.dataset.block
    bodyOf(view).focus()
    await press('{Alt>}{ArrowDown}{/Alt}')
    await waitFor(() => expect(lineRow(view, 3)).toHaveFocus())
    await expect(current()).toBe('0')
    await expectAnnounced(canvasElement, 'Change 1 of 4')
    // At the first change, Alt+↑ stays put.
    await press('{Alt>}{ArrowUp}{/Alt}')
    await expect(lineRow(view, 3)).toHaveFocus()
    await press('{Alt>}{ArrowDown}{/Alt}')
    await waitFor(() => expect(lineRow(view, 14)).toHaveFocus())
    await expect(current()).toBe('1')

    // From an unchanged line between the third and fourth changes.
    lineRow(view, 23).focus()
    await press('{Alt>}{ArrowUp}{/Alt}')
    await waitFor(() => expect(lineRow(view, 19)).toHaveFocus())
    await expect(current()).toBe('2')
    lineRow(view, 23).focus()
    await press('{Alt>}{ArrowDown}{/Alt}')
    await waitFor(() => expect(lineRow(view, 27)).toHaveFocus())
    await expect(current()).toBe('3')
    await expectAnnounced(canvasElement, 'Change 4 of 4')
    await press('{Alt>}{ArrowDown}{/Alt}')
    await expect(lineRow(view, 27)).toHaveFocus()

    // In the comment box: the keys are left to it.
    const comment = within(view).getByRole('textbox', { name: 'Comment on line 16' })
    comment.focus()
    await userEvent.type(comment, 'Off by one?{Enter}Check it.')
    // On the document, so it hears the key after React's handlers have.
    const seen = fn((event: KeyboardEvent) => event.defaultPrevented)
    const listen = (event: KeyboardEvent) => { seen(event) }
    canvasElement.ownerDocument.addEventListener('keydown', listen)
    try {
      await press('{Alt>}{ArrowUp}{/Alt}')
      await expect(comment).toHaveFocus()
      await expect(current()).toBe('3')
      await waitFor(() => expect(seen).toHaveBeenCalled())
      await expect(seen.mock.results.every(result => result.value === false)).toBe(true)
    } finally {
      canvasElement.ownerDocument.removeEventListener('keydown', listen)
    }
  },
}

// Layout, uncontrolled: the toggle switches it (click or arrow keys) and
// reports it. Each line keeps its index, and the content under a line stays
// mounted, a half-written comment and all.
export const LayoutToggle: Story = {
  name: 'Layout toggle, uncontrolled',
  args: {
    layoutToggle: true,
    renderLineAction: (line: DiffLine) => <Button size="sm" variant="ghost" icon aria-label={`Comment on line ${line.newNumber ?? line.oldNumber}`}><PlusIcon size={14} /></Button>,
    renderLineAfter: (_line: DiffLine, index: number) => index === 15 && <Textarea aria-label="Comment on line 15" rows={2} />,
  },
  play: async ({ canvasElement, args }) => {
    const view = root(canvasElement)
    const toggle = within(view).getByRole('radiogroup', { name: 'Diff layout' })
    const unified = within(toggle).getByRole('radio', { name: 'Unified' })
    const split = within(toggle).getByRole('radio', { name: 'Split' })
    await expect(unified).toHaveAttribute('aria-checked', 'true')
    const comment = within(view).getByRole('textbox', { name: 'Comment on line 15' })
    await userEvent.type(comment, 'Rounding changes the totals.')
    const actions = () => within(view).getAllByRole('button', { name: /^Comment on line/ }).length
    await expect(actions()).toBe(shownIndexes.length)

    await realClick(split)
    await waitFor(() => expect(view).toHaveAttribute('data-layout', 'split'))
    await expect(args.onLayoutChange).toHaveBeenLastCalledWith('split')
    await expect(split).toHaveAttribute('aria-checked', 'true')
    // The same element, with its text.
    await expect(within(view).getByRole('textbox', { name: 'Comment on line 15' })).toBe(comment)
    await expect(comment).toHaveValue('Rounding changes the totals.')
    // Every line still has exactly one action, and the same rows show.
    await expect(actions()).toBe(shownIndexes.length)
    await expect(view.querySelector('.sl-diff-after[data-index="15"]')?.previousElementSibling).toBe(lineRow(view, 14))

    split.focus()
    await press('{ArrowLeft}')
    await waitFor(() => expect(view).toHaveAttribute('data-layout', 'unified'))
    await expect(args.onLayoutChange).toHaveBeenLastCalledWith('unified')
    await expect(comment).toHaveValue('Rounding changes the totals.')
    await expect(indexes(view)).toEqual(shownIndexes)
  },
}

function ControlledLayout(props: { onLayoutChange: (layout: DiffViewLayout) => void }) {
  const [layout, setLayout] = useState<DiffViewLayout>('split')
  return <Stack gap={12}>
    <DiffView before={before} after={after} language="ts" title="Held layout" layoutToggle layout={layout}
      onLayoutChange={next => { props.onLayoutChange(next); setLayout(next) }} data-testid="held" />
    <DiffView before={before} after={after} language="ts" title="Fixed layout" layoutToggle layout="unified" onLayoutChange={props.onLayoutChange} data-testid="fixed" />
    <Button onClick={() => setLayout('unified')}>Show unified</Button>
  </Stack>
}

// Layout, controlled: the parent's value wins; a view held at one layout
// reports the toggle but stays put.
export const LayoutControlled: Story = {
  name: 'Layout toggle, controlled',
  render: args => <ControlledLayout onLayoutChange={args.onLayoutChange ?? (() => {})} />,
  play: async ({ canvasElement, args }) => {
    const held = root(canvasElement, 'held')
    await expect(held).toHaveAttribute('data-layout', 'split')
    await realClick(within(canvasElement).getByRole('button', { name: 'Show unified' }))
    await waitFor(() => expect(held).toHaveAttribute('data-layout', 'unified'))
    await realClick(within(held).getByRole('radio', { name: 'Split' }))
    await waitFor(() => expect(held).toHaveAttribute('data-layout', 'split'))
    await expect(args.onLayoutChange).toHaveBeenLastCalledWith('split')

    const fixed = root(canvasElement, 'fixed')
    await realClick(within(fixed).getByRole('radio', { name: 'Split' }))
    await waitFor(() => expect(args.onLayoutChange).toHaveBeenCalledTimes(2))
    await expect(fixed).toHaveAttribute('data-layout', 'unified')
    await expect(within(fixed).getByRole('radio', { name: 'Unified' })).toHaveAttribute('aria-checked', 'true')
  },
}

// Nothing changed (or no hunks): one "No changes" row, no change buttons.
export const NoChanges: Story = {
  name: 'No changes',
  render: () => <Stack gap={12}>
    <DiffView before={before} after={before} title="src/format.ts" data-testid="same" />
    <DiffView hunks={[]} label="Empty patch" data-testid="empty" />
  </Stack>,
  play: async ({ canvasElement }) => {
    for (const id of ['same', 'empty']) {
      const view = root(canvasElement, id)
      await expect(view.querySelector('.sl-diff-empty')).toHaveTextContent('No changes')
      await expect(lineRows(view)).toHaveLength(0)
      await expect(within(view).queryByRole('button', { name: 'Next change' })).toBeNull()
      await expect(view.querySelector('.sl-diff-stats .sl-sr')).toHaveTextContent('0 lines added, 0 removed')
    }
  },
}

// Line actions sit in the gutter, hidden until the row is hovered or holds
// focus, but always in the tab order: Tab goes body, then each action in
// order (and the fold between). Each gets its line and stable index.
const onComment = fn((_line: DiffLine, _index: number) => {})
export const LineActions: Story = {
  name: 'Line actions',
  render: args => <DiffView {...args} renderLineAction={(line, index) => <Button size="sm" variant="ghost" icon
    aria-label={`Comment on line ${line.newNumber ?? line.oldNumber}`} onClick={() => onComment(line, index)}><PlusIcon size={14} /></Button>} />,
  play: async ({ canvasElement }) => {
    onComment.mockClear()
    const view = root(canvasElement)
    const actions = within(view).getAllByRole('button', { name: /^Comment on line/ })
    await expect(actions).toHaveLength(shownIndexes.length)
    const first = actions[0]
    await expect(first.closest('.sl-diff-action')).not.toBeNull()
    await expect(lineRow(view, 0).firstElementChild).toBe(first.closest('.sl-diff-action'))
    // One line tall: the 28px button overhangs instead of growing the row.
    await expect(rect(lineRow(view, 0)).height).toBeLessThan(rect(first).height)
    await expect(getComputedStyle(first.closest('.sl-diff-action') as Element).opacity).toBe('0')

    bodyOf(view).focus()
    await press('{Tab}')
    await expect(first).toHaveFocus()
    await expect(first).toHaveAccessibleName('Comment on line 1')
    await waitFor(() => expect(getComputedStyle(first.closest('.sl-diff-action') as Element).opacity).toBe('1'))
    await press('{Tab}')
    await expect(within(view).getByRole('button', { name: 'Comment on line 2' })).toHaveFocus()
    // Line 7's action, then the fold, then line 12 (new numbering) after it.
    within(view).getByRole('button', { name: 'Comment on line 7' }).focus()
    await press('{Tab}')
    await expect(button(view, 'Show 4 unchanged lines')).toHaveFocus()
    await press('{Tab}')
    await expect(within(view).getByRole('button', { name: 'Comment on line 12' })).toHaveFocus()

    await realClick(within(view).getByRole('button', { name: 'Comment on line 4' }))
    await waitFor(() => expect(onComment).toHaveBeenCalledTimes(1))
    const [line, index] = onComment.mock.calls[0]
    await expect(index).toBe(3)
    await expect(line).toMatchObject({ type: 'add', newNumber: 4, text: newLines[3] })

    // Hovering a row shows its action.
    if (inVitest()) {
      const { userEvent: browser } = await import('vitest/browser')
      await browser.hover(lineRow(view, 20))
      await waitFor(() => expect(getComputedStyle(lineRow(view, 20).querySelector('.sl-diff-action') as Element).opacity).toBe('1'))
    }
  },
}

// Under RTL the bar mirrors (title on the right, buttons on the left), but
// the body stays left to right, numbers on the left; the content under a line
// follows the page.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { renderLineAfter: (_line: DiffLine, index: number) => index === 3 && <span>הערה</span> },
  render: args => <Slant dir="rtl"><DiffView {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const view = root(canvasElement)
    await expect(getComputedStyle(view).direction).toBe('rtl')
    const body = bodyOf(view)
    await expect(getComputedStyle(body).direction).toBe('ltr')
    const title = view.querySelector('.sl-diff-title')
    if (!title) throw new Error('No title')
    await expect(rect(button(view, 'Next change')).right).toBeLessThanOrEqual(rect(title).left)
    const row = lineRow(view, 0)
    const [number] = Array.from(row.querySelectorAll('.sl-diff-number'))
    await expect(rect(number).left - rect(body).left).toBeLessThan(4)
    await expect(rect(number).right).toBeLessThanOrEqual(rect(row.querySelector('.sl-diff-code') as Element).left)
    const note = view.querySelector('.sl-diff-after-content')
    if (!note) throw new Error('No note')
    await expect(getComputedStyle(note).direction).toBe('rtl')
  },
}

// wrap breaks long lines; without it the body scrolls sideways, every row's
// tint as wide as the widest line, and the content under a line stays at the
// visible width, in view. maxHeight caps the body, which scrolls itself.
export const WrapAndHeight: Story = {
  name: 'Wrap and max height',
  render: args => <Stack gap={12} style={{ inlineSize: 360 }}>
    <DiffView {...args} wrap label="src/format.ts, wrapped" data-testid="wrapped" />
    <DiffView {...args} maxHeight={160} data-testid="scrolls"
      renderLineAfter={(_line, index) => index === 15 && <span>A note under the line.</span>} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const wrapped = root(canvasElement, 'wrapped')
    const wrappedBody = bodyOf(wrapped)
    await expect(wrapped).toHaveAttribute('data-wrap', '')
    await expect(wrappedBody.scrollWidth).toBeLessThanOrEqual(wrappedBody.clientWidth)
    await expect(getComputedStyle(lineRow(wrapped, 16).querySelector('.sl-diff-code') as Element).whiteSpace).toBe('pre-wrap')
    // The long template line takes several rows; its number stays at the top.
    const long = lineRow(wrapped, 16)
    await expect(rect(long).height).toBeGreaterThan(rect(lineRow(wrapped, 17)).height * 1.5)
    await expect(Math.abs(rect(long.querySelector('.sl-diff-number') as Element).top - rect(long).top)).toBeLessThan(1)

    const scrolls = root(canvasElement, 'scrolls')
    const body = bodyOf(scrolls)
    await expect(body.style.maxHeight).toBe('160px')
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    await expect(body.scrollWidth).toBeGreaterThan(body.clientWidth)
    const rowsWidth = (scrolls.querySelector('.sl-diff-rows') as HTMLElement).scrollWidth
    await expect(Math.abs(rect(lineRow(scrolls, 0)).width - rowsWidth)).toBeLessThan(1)
    await expect(Math.abs(rect(lineRow(scrolls, 16)).width - rect(lineRow(scrolls, 0)).width)).toBeLessThan(1)
    body.scrollLeft = 120
    const note = scrolls.querySelector('.sl-diff-after-content') as HTMLElement
    await waitFor(() => expect(Math.abs(rect(note).left - rect(body).left)).toBeLessThan(1.5))
    await expect(Math.abs(rect(note).width - body.clientWidth)).toBeLessThan(1.5)
  },
}

// The ref reaches the root div, with className, style and other attributes.
const viewRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <DiffView {...args} ref={viewRef} className="review-diff" style={{ marginBlock: 8 }} data-testid="view" />,
  play: async ({ canvasElement }) => {
    const view = within(canvasElement).getByTestId('view')
    await expect(viewRef.current).toBe(view)
    await expect(view).toHaveClass('sl-diff', 'review-diff')
    await expect(view.style.marginBlock).toBe('8px')
  },
}

export const DocsDemo = docsDemo('diff-view')
