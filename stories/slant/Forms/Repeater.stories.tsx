import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Field, Input, Repeater, Row, Slant, Stack, type RepeaterProps, type RepeaterRow } from '@tutn/slant'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { inVitest, press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

type Link = { label: string; url: string }
const links: Link[] = [
  { label: 'Site', url: 'https://tutn.io' },
  { label: 'Docs', url: 'https://tutn.io/lab/slant' },
  { label: 'Blog', url: 'https://tutn.io/blog' },
]
const blank = (): Link => ({ label: '', url: '' })
const linkLabel = (link: Link, index: number) => link.label || `Link ${index + 1}`

// A row's fields: the label and the URL, named by position, the URL's id built from row.id.
const linkRow = (link: Link, row: RepeaterRow<Link>) => <Row gap={8}>
  <Input aria-label={`Label ${row.index + 1}`} value={link.label} style={{ flex: '1 1 6rem', width: 'auto' }}
    onChange={event => row.update({ ...link, label: event.target.value })} />
  <Input id={`${row.id}-url`} aria-label={`URL ${row.index + 1}`} value={link.url} style={{ flex: '2 1 10rem', width: 'auto' }}
    onChange={event => row.update(current => ({ ...current, url: event.target.value }))} />
</Row>

type LinksProps = Partial<RepeaterProps<Link>> & { initial?: Link[]; onChange?: (value: Link[]) => void }
// Holds the links as a controlled caller would.
function Links({ initial = links, onChange, ...props }: LinksProps) {
  const [value, setValue] = useState(initial)
  return <Repeater label="Links" newItem={blank} itemLabel={linkLabel} {...props} value={value}
    onValueChange={next => { setValue(next); onChange?.(next) }}>
    {props.children ?? linkRow}
  </Repeater>
}

const listIn = (canvasElement: HTMLElement, name = 'Links') => within(canvasElement).getByRole('group', { name })
const rowsOf = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLLIElement>(':scope > .sl-repeater-list > .sl-repeater-row'))
const rowNames = (root: HTMLElement) => rowsOf(root).map(row => row.querySelector('.sl-repeater-item')?.getAttribute('aria-label'))
const buttonIn = (root: HTMLElement, name: string) => within(root).getByRole('button', { name })
const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent
const gripOf = (row: HTMLElement) => row.querySelector('.sl-repeater-handle') as HTMLElement
const middle = (element: Element) => {
  const box = element.getBoundingClientRect()
  return box.top + box.height / 2
}

// Called with every value the stories' lists report.
const onMoveChange = fn()
const onLimitChange = fn()
const onDragChange = fn()
const onDisabledChange = fn()

const meta = {
  title: 'Slant/Forms/Repeater',
  component: Repeater,
  tags: ['slant'],
  ...slantStory,
  render: () => <Links />,
} satisfies Meta<typeof Repeater>
export default meta
// Rendered with its own state, so the stories take no args.
type Story = StoryObj

export const Playground: Story = {}

// The anatomy: a group named by `label`, an ordered list of rows, each a
// group named by itemLabel holding a grip (hidden), the fields and three
// named buttons; Add after the list. The ends are aria-disabled.
export const Anatomy: Story = {
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement)
    await expect(root).toHaveClass('sl-repeater')
    await expect(root).toHaveAttribute('aria-label', 'Links')
    await expect(root).toHaveAttribute('data-size', 'md')
    await expect(root.querySelector(':scope > ol.sl-repeater-list')).not.toBeNull()
    await expect(rowNames(root)).toEqual(['Site', 'Docs', 'Blog'])
    const [first, second, third] = rowsOf(root)
    await expect(within(first).getByRole('group', { name: 'Site' })).toBeInTheDocument()
    await expect(gripOf(first)).toHaveAttribute('aria-hidden', 'true')
    await expect(first).toHaveAttribute('data-reorder-index', '0')
    await expect(within(first).getAllByRole('button').map(button => button.getAttribute('aria-label')))
      .toEqual(['Move Site up', 'Move Site down', 'Remove Site'])
    await expect(buttonIn(first, 'Move Site up')).toHaveAttribute('aria-disabled', 'true')
    await expect(buttonIn(first, 'Move Site down')).not.toHaveAttribute('aria-disabled')
    await expect(buttonIn(second, 'Move Docs up')).not.toHaveAttribute('aria-disabled')
    await expect(buttonIn(third, 'Move Blog down')).toHaveAttribute('aria-disabled', 'true')
    await expect(buttonIn(third, 'Remove Blog')).not.toHaveAttribute('aria-disabled')
    const add = buttonIn(root, 'Add')
    await expect(add).toHaveClass('sl-repeater-add')
    await expect(add).toHaveAttribute('data-variant', 'secondary')
    await expect(root.querySelector('.sl-repeater-empty')).toBeNull()
  },
}

// Tab walks each row's fields, then its buttons (an aria-disabled one too,
// so focus survives a move to an end), row by row, then Add.
export const TabOrder: Story = {
  name: 'Tab order',
  render: () => <Links initial={links.slice(0, 2)} />,
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement)
    const order = ['Label 1', 'URL 1', 'Move Site up', 'Move Site down', 'Remove Site', 'Label 2', 'URL 2', 'Move Docs up', 'Move Docs down', 'Remove Docs', 'Add']
    within(root).getByRole('textbox', { name: 'Label 1' }).focus()
    for (const [index, name] of order.entries()) {
      if (index > 0) await press('{Tab}')
      await waitFor(() => expect(root.ownerDocument.activeElement).toHaveAccessibleName(name))
    }
    await press('{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(buttonIn(root, 'Remove Docs')).toHaveFocus())
  },
}

// A press on Move down or Move up moves the row one place, focus stays on
// the pressed button in the moved row, and the move is announced. Enter and
// Space do the same; at the end the button does nothing.
export const MoveButtons: Story = {
  name: 'Move buttons',
  render: () => <Links onChange={onMoveChange} />,
  play: async ({ canvasElement }) => {
    onMoveChange.mockClear()
    const root = listIn(canvasElement)
    await realClick(buttonIn(root, 'Move Site down'))
    await waitFor(() => expect(rowNames(root)).toEqual(['Docs', 'Site', 'Blog']))
    await waitFor(() => expect(buttonIn(root, 'Move Site down')).toHaveFocus())
    await expect(rowsOf(root)[1].contains(buttonIn(root, 'Move Site down'))).toBe(true)
    await expect(onMoveChange).toHaveBeenLastCalledWith([links[1], links[0], links[2]])
    await waitFor(() => expect(announced(canvasElement)).toBe('Site, moved to 2 of 3'))
    await press('{Enter}')
    await waitFor(() => expect(rowNames(root)).toEqual(['Docs', 'Blog', 'Site']))
    await waitFor(() => expect(buttonIn(root, 'Move Site down')).toHaveFocus())
    await expect(buttonIn(root, 'Move Site down')).toHaveAttribute('aria-disabled', 'true')
    await waitFor(() => expect(announced(canvasElement)).toBe('Site, moved to 3 of 3'))
    await press(' ')
    await expect(rowNames(root)).toEqual(['Docs', 'Blog', 'Site'])
    await expect(onMoveChange).toHaveBeenCalledTimes(2)
    await press('{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(buttonIn(root, 'Move Site up')).toHaveFocus())
    await press(' ')
    await waitFor(() => expect(rowNames(root)).toEqual(['Docs', 'Site', 'Blog']))
    await waitFor(() => expect(buttonIn(root, 'Move Site up')).toHaveFocus())
    // A trusted click refuses an aria-disabled button, so this one is synthetic.
    await userEvent.click(buttonIn(root, 'Move Docs up'))
    await expect(rowNames(root)).toEqual(['Docs', 'Site', 'Blog'])
    await expect(onMoveChange).toHaveBeenCalledTimes(3)
  },
}

// On a move button, Alt+ArrowUp and Alt+ArrowDown move the row one place,
// Alt+Home and Alt+End to either end; focus stays on the button. The keys
// belong to the buttons, not the row: Alt+ArrowDown in a field does nothing.
export const AltKeys: Story = {
  name: 'Alt+Arrow keys',
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement)
    buttonIn(root, 'Move Blog up').focus()
    await press('{Alt>}{ArrowUp}{/Alt}')
    await waitFor(() => expect(rowNames(root)).toEqual(['Site', 'Blog', 'Docs']))
    await waitFor(() => expect(buttonIn(root, 'Move Blog up')).toHaveFocus())
    await waitFor(() => expect(announced(canvasElement)).toBe('Blog, moved to 2 of 3'))
    await press('{Alt>}{Home}{/Alt}')
    await waitFor(() => expect(rowNames(root)).toEqual(['Blog', 'Site', 'Docs']))
    await expect(buttonIn(root, 'Move Blog up')).toHaveFocus()
    await expect(buttonIn(root, 'Move Blog up')).toHaveAttribute('aria-disabled', 'true')
    await waitFor(() => expect(announced(canvasElement)).toBe('Blog, moved to 1 of 3'))
    await press('{Alt>}{End}{/Alt}')
    await waitFor(() => expect(rowNames(root)).toEqual(['Site', 'Docs', 'Blog']))
    await waitFor(() => expect(buttonIn(root, 'Move Blog up')).toHaveFocus())
    await waitFor(() => expect(announced(canvasElement)).toBe('Blog, moved to 3 of 3'))
    await press('{Alt>}{ArrowDown}{/Alt}')
    await expect(rowNames(root)).toEqual(['Site', 'Docs', 'Blog'])
    buttonIn(root, 'Move Site down').focus()
    await press('{Alt>}{ArrowDown}{/Alt}')
    await waitFor(() => expect(rowNames(root)).toEqual(['Docs', 'Site', 'Blog']))
    await waitFor(() => expect(buttonIn(root, 'Move Site down')).toHaveFocus())
    // In a field, the row doesn't move.
    within(root).getByRole('textbox', { name: 'URL 1' }).focus()
    await press('{Alt>}{ArrowDown}{/Alt}')
    await expect(rowNames(root)).toEqual(['Docs', 'Site', 'Blog'])
  },
}

// Add appends newItem(), focuses the new row's first field and announces it.
// Remove announces and moves focus into the next row, the previous one when
// it was the last, or to Add when none are left, where the empty line shows.
export const AddAndRemove: Story = {
  name: 'Add and remove',
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement)
    await realClick(buttonIn(root, 'Add'))
    await waitFor(() => expect(rowNames(root)).toEqual(['Site', 'Docs', 'Blog', 'Link 4']))
    await waitFor(() => expect(within(root).getByRole('textbox', { name: 'Label 4' })).toHaveFocus())
    await waitFor(() => expect(announced(canvasElement)).toBe('Link 4 added'))
    await userEvent.type(within(root).getByRole('textbox', { name: 'Label 4' }), 'Shop')
    await waitFor(() => expect(rowNames(root)).toEqual(['Site', 'Docs', 'Blog', 'Shop']))

    buttonIn(root, 'Remove Docs').focus()
    await press('{Enter}')
    await waitFor(() => expect(rowNames(root)).toEqual(['Site', 'Blog', 'Shop']))
    await waitFor(() => expect(within(root).getByRole('textbox', { name: 'Label 2' })).toHaveFocus())
    await expect(within(root).getByRole('textbox', { name: 'Label 2' })).toHaveValue('Blog')
    await waitFor(() => expect(announced(canvasElement)).toBe('Docs removed'))

    buttonIn(root, 'Remove Shop').focus()
    await press(' ')
    await waitFor(() => expect(rowNames(root)).toEqual(['Site', 'Blog']))
    await waitFor(() => expect(within(root).getByRole('textbox', { name: 'Label 2' })).toHaveFocus())
    await waitFor(() => expect(announced(canvasElement)).toBe('Shop removed'))

    await realClick(buttonIn(root, 'Remove Site'))
    await waitFor(() => expect(rowNames(root)).toEqual(['Blog']))
    await realClick(buttonIn(root, 'Remove Blog'))
    await waitFor(() => expect(buttonIn(root, 'Add')).toHaveFocus())
    await expect(root.querySelector('.sl-repeater-list')).toBeNull()
    await expect(root.querySelector('.sl-repeater-empty')).toHaveTextContent('Nothing here yet.')
    await press('{Enter}')
    await waitFor(() => expect(within(root).getByRole('textbox', { name: 'Label 1' })).toHaveFocus())
  },
}

// At max, Add is aria-disabled and says why; at min, Remove is. Pressing
// either there changes nothing.
export const Limits: Story = {
  render: () => <Links min={1} max={3} onChange={onLimitChange} />,
  play: async ({ canvasElement }) => {
    onLimitChange.mockClear()
    const root = listIn(canvasElement)
    const add = buttonIn(root, 'Add')
    await expect(add).toHaveAttribute('aria-disabled', 'true')
    await expect(add).toHaveAccessibleDescription('At most 3')
    // A trusted click refuses an aria-disabled button: a synthetic one, then Enter.
    await userEvent.click(add)
    add.focus()
    await press('{Enter}')
    await expect(rowNames(root)).toEqual(['Site', 'Docs', 'Blog'])
    await expect(onLimitChange).not.toHaveBeenCalled()
    await expect(buttonIn(root, 'Remove Site')).not.toHaveAttribute('aria-disabled')
    await realClick(buttonIn(root, 'Remove Site'))
    await waitFor(() => expect(add).not.toHaveAttribute('aria-disabled'))
    await expect(add).not.toHaveAttribute('aria-describedby')
    await realClick(buttonIn(root, 'Remove Docs'))
    await waitFor(() => expect(rowNames(root)).toEqual(['Blog']))
    const remove = buttonIn(root, 'Remove Blog')
    await expect(remove).toHaveAttribute('aria-disabled', 'true')
    await expect(remove).toHaveAccessibleDescription('At least 1')
    remove.focus()
    await press('{Enter}')
    await expect(rowNames(root)).toEqual(['Blog'])
    await expect(onLimitChange).toHaveBeenCalledTimes(2)
  },
}

// A drag from the grip reorders live and announces where the row landed.
// In the vitest run the drag is the browser's own (trusted pointer events);
// in Storybook's UI, storybook/test's pointer events.
async function drag(grip: HTMLElement, to: { x: number; y: number }) {
  if (inVitest()) {
    const { userEvent: browser } = await import('vitest/browser')
    const box = grip.getBoundingClientRect()
    await browser.dragAndDrop(grip, grip.ownerDocument.body, {
      sourcePosition: { x: box.width / 2, y: box.height / 2 },
      targetPosition: { x: to.x, y: to.y },
    })
    return
  }
  const box = grip.getBoundingClientRect()
  await userEvent.pointer([
    { keys: '[MouseLeft>]', target: grip, coords: { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 } },
    { target: grip, coords: { clientX: to.x, clientY: to.y } },
    { keys: '[/MouseLeft]', target: grip },
  ])
}
export const PointerDrag: Story = {
  name: 'Pointer drag',
  render: () => <Links onChange={onDragChange} />,
  play: async ({ canvasElement }) => {
    onDragChange.mockClear()
    const root = listIn(canvasElement)
    const [site, , blog] = rowsOf(root)
    const grip = gripOf(site)
    // Past the middle of the last row, in the grip's column.
    const blogBox = blog.getBoundingClientRect()
    await drag(grip, { x: grip.getBoundingClientRect().left + 6, y: blogBox.top + blogBox.height * 0.8 })
    await waitFor(() => expect(rowNames(root)).toEqual(['Docs', 'Blog', 'Site']))
    await expect(onDragChange).toHaveBeenLastCalledWith([links[1], links[2], links[0]])
    await waitFor(() => expect(announced(canvasElement)).toBe('Site, moved to 3 of 3'))
    await waitFor(() => expect(root).not.toHaveAttribute('data-dragging'))
    await expect(rowsOf(root)[2]).not.toHaveAttribute('data-dragging')
    // The grip cursor says it can be dragged.
    await expect(getComputedStyle(grip).cursor).toBe('grab')
  },
}

// While a row is dragged it and the root carry data-dragging; Escape puts
// it back where the drag began and says so. The pointer here is
// fireEvent's, since a trusted drag can't stop half-way for a key.
export const EscapeDuringDrag: Story = {
  name: 'Escape during a drag',
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement)
    const [site, docs] = rowsOf(root)
    const grip = gripOf(site)
    const box = grip.getBoundingClientRect()
    const pointer = { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: box.left + 6 }
    fireEvent.pointerDown(grip, { ...pointer, clientY: middle(grip) })
    await waitFor(() => expect(root).toHaveAttribute('data-dragging'))
    await expect(site).toHaveAttribute('data-dragging')
    fireEvent.pointerMove(grip, { ...pointer, clientY: docs.getBoundingClientRect().bottom - 4 })
    await waitFor(() => expect(rowNames(root)).toEqual(['Docs', 'Site', 'Blog']))
    await expect(rowsOf(root)[1]).toHaveAttribute('data-dragging')
    await press('{Escape}')
    await waitFor(() => expect(rowNames(root)).toEqual(['Site', 'Docs', 'Blog']))
    await waitFor(() => expect(root).not.toHaveAttribute('data-dragging'))
    await waitFor(() => expect(announced(canvasElement)).toBe('Site is back where it started'))
    fireEvent.pointerUp(grip, { ...pointer, buttons: 0, clientY: middle(grip) })
    await expect(rowNames(root)).toEqual(['Site', 'Docs', 'Blog'])
  },
}

// Each row keeps its React key as it moves: a field's own state (an
// uncontrolled note here) and row.id go with the row, with Repeater's ids
// and with getKey's.
type Task = { id: string; title: string }
const tasks: Task[] = [{ id: 'a', title: 'Plan' }, { id: 'b', title: 'Build' }, { id: 'c', title: 'Ship' }]
function Tasks({ keyed }: { keyed?: boolean }) {
  const [value, setValue] = useState(tasks)
  return <Repeater label={keyed ? 'Keyed' : 'Own ids'} value={value} onValueChange={setValue} getKey={keyed ? task => task.id : undefined}
    newItem={() => ({ id: String(Math.random()), title: 'New' })} itemLabel={task => task.title}>
    {(task, row) => <Input id={`${row.id}-note`} aria-label={`Note for ${task.title}`} defaultValue="" />}
  </Repeater>
}
export const RowsKeepTheirState: Story = {
  name: 'Rows keep their state',
  render: () => <Stack gap={16}><Tasks /><Tasks keyed /></Stack>,
  play: async ({ canvasElement }) => {
    for (const name of ['Own ids', 'Keyed']) {
      const root = listIn(canvasElement, name)
      const note = within(root).getByRole('textbox', { name: 'Note for Plan' })
      const id = note.id
      await userEvent.type(note, 'first')
      await realClick(buttonIn(root, 'Move Plan down'))
      await waitFor(() => expect(rowNames(root)).toEqual(['Build', 'Plan', 'Ship']))
      const moved = within(root).getByRole('textbox', { name: 'Note for Plan' })
      await expect(moved).toBe(note)
      await expect(moved).toHaveValue('first')
      await expect(moved.id).toBe(id)
      await expect(within(rowsOf(root)[1]).getByRole('textbox')).toBe(note)
    }
    await expect(within(listIn(canvasElement, 'Keyed')).getByRole('textbox', { name: 'Note for Build' }).id).toContain('key-b')
  },
}

// Controlled: the parent's value is the list. A change the parent takes
// keeps each row's id with its item; a value from outside keeps the ids by
// position; a value that never changes holds.
function Parent() {
  const [value, setValue] = useState(links)
  return <Stack gap={12}>
    <Repeater label="Links" value={value} onValueChange={setValue} newItem={blank} itemLabel={linkLabel}>{linkRow}</Repeater>
    <Row gap={8}>
      <Button size="sm" onClick={() => setValue(current => [...current].reverse())}>Reverse</Button>
      <Button size="sm" onClick={() => setValue([links[0]])}>Just the site</Button>
    </Row>
    <Repeater label="Fixed" value={links} newItem={blank} itemLabel={linkLabel}>{linkRow}</Repeater>
  </Stack>
}
export const ControlledValue: Story = {
  name: 'Controlled',
  render: () => <Parent />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = listIn(canvasElement)
    const urlIds = () => rowsOf(root).map(row => within(row).getAllByRole('textbox')[1].id)
    const [siteId, docsId, blogId] = urlIds()
    await realClick(buttonIn(root, 'Move Site down'))
    await waitFor(() => expect(rowNames(root)).toEqual(['Docs', 'Site', 'Blog']))
    await expect(urlIds()).toEqual([docsId, siteId, blogId])
    await realClick(canvas.getByRole('button', { name: 'Reverse' }))
    await waitFor(() => expect(rowNames(root)).toEqual(['Blog', 'Site', 'Docs']))
    // From outside: the ids stay by position.
    await expect(urlIds()).toEqual([docsId, siteId, blogId])
    await realClick(canvas.getByRole('button', { name: 'Just the site' }))
    await waitFor(() => expect(rowNames(root)).toEqual(['Site']))
    await expect(urlIds()).toEqual([docsId])

    const fixed = listIn(canvasElement, 'Fixed')
    await realClick(buttonIn(fixed, 'Move Site down'))
    await realClick(buttonIn(fixed, 'Remove Docs'))
    await realClick(buttonIn(fixed, 'Add'))
    await expect(rowNames(fixed)).toEqual(['Site', 'Docs', 'Blog'])
  },
}

// Uncontrolled from defaultValue; row.update writes back; the ref,
// className and other attributes reach the root.
const repeaterRef = createRef<HTMLDivElement>()
const onUncontrolledChange = fn()
export const Uncontrolled: Story = {
  render: () => <Repeater ref={repeaterRef} label="Links" defaultValue={links.slice(0, 2)} newItem={blank} itemLabel={linkLabel}
    onValueChange={onUncontrolledChange} className="links" data-testid="links">{linkRow}</Repeater>,
  play: async ({ canvasElement }) => {
    onUncontrolledChange.mockClear()
    const root = listIn(canvasElement)
    await expect(repeaterRef.current).toBe(root)
    await expect(root).toHaveClass('sl-repeater', 'links')
    await expect(root).toHaveAttribute('data-testid', 'links')
    const url = within(root).getByRole('textbox', { name: 'URL 2' })
    await userEvent.clear(url)
    await userEvent.type(url, 'x.io')
    await waitFor(() => expect(url).toHaveValue('x.io'))
    await expect(onUncontrolledChange).toHaveBeenLastCalledWith([links[0], { label: 'Docs', url: 'x.io' }])
    await realClick(buttonIn(root, 'Move Docs up'))
    await waitFor(() => expect(rowNames(root)).toEqual(['Docs', 'Site']))
    await expect(onUncontrolledChange).toHaveBeenLastCalledWith([{ label: 'Docs', url: 'x.io' }, links[0]])
  },
}

// Inside a Field: the label names the group through aria-labelledby (the
// label has no `for`), the description and error describe it, invalid marks
// it, and the fields inside keep their own ids.
export const InField: Story = {
  name: 'In a field',
  render: () => <Field invalid>
    <Field.Label>Links</Field.Label>
    <Repeater defaultValue={links.slice(0, 2)} newItem={blank} itemLabel={linkLabel} label="Ignored">{linkRow}</Repeater>
    <Field.Description>Shown on the post.</Field.Description>
    <Field.Error>Check the links.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = listIn(canvasElement)
    const label = canvas.getByText('Links')
    const description = canvas.getByText('Shown on the post.')
    const error = canvas.getByText('Check the links.').closest('p') as HTMLElement
    await expect(root).toHaveAttribute('aria-labelledby', label.id)
    await expect(root).not.toHaveAttribute('aria-label')
    await expect(root).toHaveAttribute('aria-describedby', `${description.id} ${error.id}`)
    await expect(root).toHaveAttribute('data-invalid')
    await expect(label.closest('label')).not.toHaveAttribute('for')
    for (const input of within(root).getAllByRole('textbox')) {
      await expect(input).not.toHaveAttribute('aria-describedby')
      await expect(input).not.toHaveAttribute('aria-invalid')
    }
    // The rows' box takes the danger colour, the error's.
    await expect(getComputedStyle(root.querySelector('.sl-repeater-list') as HTMLElement).borderTopColor).toBe(getComputedStyle(error).color)
  },
}

// Disabled, by the Field or itself: the group says so, its buttons are
// disabled and the grip doesn't drag. The fields are the caller's to disable.
export const Disabled: Story = {
  render: () => <Stack gap={16}>
    <Field disabled>
      <Field.Label>Links</Field.Label>
      <Repeater defaultValue={links.slice(0, 2)} newItem={blank} itemLabel={linkLabel} onValueChange={onDisabledChange}>
        {(link, row) => <Input disabled aria-label={`URL ${row.index + 1}`} value={link.url} readOnly />}
      </Repeater>
    </Field>
    <Repeater label="Own" disabled defaultValue={links.slice(0, 1)} newItem={blank} itemLabel={linkLabel}>{linkRow}</Repeater>
  </Stack>,
  play: async ({ canvasElement }) => {
    onDisabledChange.mockClear()
    for (const name of ['Links', 'Own']) {
      const root = listIn(canvasElement, name)
      await expect(root).toHaveAttribute('aria-disabled', 'true')
      await expect(root).toHaveAttribute('data-disabled')
      for (const button of within(root).getAllByRole('button')) await expect(button).toBeDisabled()
    }
    const root = listIn(canvasElement)
    const [site] = rowsOf(root)
    const grip = gripOf(site)
    const pointer = { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: grip.getBoundingClientRect().left + 6 }
    fireEvent.pointerDown(grip, { ...pointer, clientY: middle(grip) })
    fireEvent.pointerMove(grip, { ...pointer, clientY: rowsOf(root)[1].getBoundingClientRect().bottom - 2 })
    fireEvent.pointerUp(grip, { ...pointer, buttons: 0 })
    await expect(root).not.toHaveAttribute('data-dragging')
    await expect(rowNames(root)).toEqual(['Site', 'Docs'])
    await expect(onDisabledChange).not.toHaveBeenCalled()
  },
}

// Read-only: no grip, no move or remove buttons, no Add; the rows stay.
export const ReadOnly: Story = {
  name: 'Read-only',
  render: () => <Field readOnly>
    <Field.Label>Links</Field.Label>
    <Repeater defaultValue={links} newItem={blank} itemLabel={linkLabel} min={1} max={3}>
      {(link, row) => <Input readOnly aria-label={`URL ${row.index + 1}`} value={link.url} />}
    </Repeater>
  </Field>,
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement)
    await expect(root).toHaveAttribute('data-readonly')
    await expect(rowNames(root)).toEqual(['Site', 'Docs', 'Blog'])
    await expect(within(root).queryAllByRole('button')).toEqual([])
    await expect(root.querySelector('.sl-repeater-handle')).toBeNull()
    await expect(root.querySelector('.sl-repeater-actions')).toBeNull()
    await expect(root.querySelector('[hidden]')).toBeNull()
  },
}

// No rows: the empty line, the caller's or the root's words, and no list.
export const Empty: Story = {
  render: () => <Stack gap={16}>
    <Repeater label="Links" newItem={blank}>{linkRow}</Repeater>
    <Repeater label="Steps" defaultValue={[]} newItem={() => ({ label: '', url: '' })} empty="No steps yet. Add the first one." addLabel="Add step">{linkRow}</Repeater>
  </Stack>,
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement)
    await expect(root.querySelector('.sl-repeater-list')).toBeNull()
    await expect(root.querySelector('p.sl-repeater-empty')).toHaveTextContent('Nothing here yet.')
    const steps = listIn(canvasElement, 'Steps')
    await expect(steps.querySelector('.sl-repeater-empty')).toHaveTextContent('No steps yet. Add the first one.')
    await realClick(buttonIn(steps, 'Add step'))
    await waitFor(() => expect(rowNames(steps)).toEqual(['Item 1']))
    await expect(steps.querySelector('.sl-repeater-empty')).toBeNull()
  },
}

// Under RTL the grip sits at the inline start (the right) and the buttons at
// the inline end (the left); Up and Down still move the row up and down.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Links /></Slant>,
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement)
    await expect(getComputedStyle(root).direction).toBe('rtl')
    const [site] = rowsOf(root)
    const grip = gripOf(site).getBoundingClientRect()
    const content = (site.querySelector('.sl-repeater-content') as HTMLElement).getBoundingClientRect()
    const actions = (site.querySelector('.sl-repeater-actions') as HTMLElement).getBoundingClientRect()
    await expect(grip.left).toBeGreaterThanOrEqual(content.right)
    await expect(actions.right).toBeLessThanOrEqual(content.left)
    buttonIn(root, 'Move Site down').focus()
    await press('{Alt>}{ArrowDown}{/Alt}')
    await waitFor(() => expect(rowNames(root)).toEqual(['Docs', 'Site', 'Blog']))
  },
}

// In a narrow container the buttons wrap under the fields, at the inline end.
export const Narrow: Story = {
  render: () => <div style={{ width: 300 }}><Links initial={links.slice(0, 1)} /></div>,
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement)
    const [site] = rowsOf(root)
    const content = (site.querySelector('.sl-repeater-content') as HTMLElement).getBoundingClientRect()
    const actions = (site.querySelector('.sl-repeater-actions') as HTMLElement).getBoundingClientRect()
    await expect(actions.top).toBeGreaterThanOrEqual(content.bottom)
    await expect(Math.abs(actions.right - content.right)).toBeLessThan(2)
  },
}

// Fields with a name submit as their rows stand: after a move, in the new order.
export const FormFields: Story = {
  name: 'Fields in a form',
  render: () => <form aria-label="Post">
    <Repeater label="Links" defaultValue={links} newItem={blank} itemLabel={linkLabel}>
      {(link, row) => <Input name="url" aria-label={`URL ${row.index + 1}`} value={link.url}
        onChange={event => row.update({ ...link, url: event.target.value })} />}
    </Repeater>
  </form>,
  play: async ({ canvasElement }) => {
    const form = within(canvasElement).getByRole('form', { name: 'Post' }) as HTMLFormElement
    await expect(new FormData(form).getAll('url')).toEqual(links.map(link => link.url))
    await realClick(buttonIn(listIn(canvasElement), 'Move Blog up'))
    await waitFor(() => expect(new FormData(form).getAll('url')).toEqual([links[0].url, links[2].url, links[1].url]))
  },
}

// Small: the row buttons and Add at the small control size.
export const Small: Story = {
  render: () => <Links size="sm" />,
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement)
    await expect(root).toHaveAttribute('data-size', 'sm')
    for (const button of within(root).getAllByRole('button')) await expect(button).toHaveAttribute('data-size', 'sm')
  },
}

// The names and announcements come from the root's messages; addLabel and
// itemLabel win for one list.
export const Messages: Story = {
  render: () => <Slant messages={{
    itemName: position => `Ligne ${position}`, addItem: 'Ajouter', removeItem: name => `Supprimer ${name}`,
    moveItemUp: name => `Monter ${name}`, moveItemDown: name => `Descendre ${name}`, itemAdded: name => `${name} ajoutée`,
  }}>
    <Repeater label="Liens" defaultValue={[blank()]} newItem={blank}>{linkRow}</Repeater>
  </Slant>,
  play: async ({ canvasElement }) => {
    const root = listIn(canvasElement, 'Liens')
    await expect(rowNames(root)).toEqual(['Ligne 1'])
    await expect(within(root).getAllByRole('button').map(button => button.getAttribute('aria-label')))
      .toEqual(['Monter Ligne 1', 'Descendre Ligne 1', 'Supprimer Ligne 1', null])
    await realClick(buttonIn(root, 'Ajouter'))
    await waitFor(() => expect(rowNames(root)).toEqual(['Ligne 1', 'Ligne 2']))
    await waitFor(() => expect(canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent).toBe('Ligne 2 ajoutée'))
  },
}

export const DocsDemo = docsDemo('repeater')
