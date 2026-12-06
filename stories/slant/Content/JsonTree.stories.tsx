import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, JsonTree, Row, Slant, Stack, type JsonTreeProps } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test'
import { parkPointer, press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const writeText = fn(async (_text: string) => {})
function clipboard(write: ((text: string) => Promise<void>) | undefined) {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: write ? { writeText: write } : undefined })
  return () => {
    if (original) Object.defineProperty(navigator, 'clipboard', original)
    else Reflect.deleteProperty(navigator, 'clipboard')
  }
}

const payload = {
  id: 'run_8f2c91',
  status: 'succeeded',
  attempts: 3,
  cached: false,
  error: null,
  user: { name: 'Ada', 'first name': 'Ada Lovelace', tags: ['admin', 'ops', 'beta'] },
  steps: [{ name: 'build', ms: 8120 }, { name: 'test', ms: 20431 }],
  empty: {},
}
const rootPaths = ['$', '$.id', '$.status', '$.attempts', '$.cached', '$.error', '$.user', '$.steps', '$.empty']

const meta = {
  title: 'Slant/Content/JsonTree',
  component: JsonTree,
  tags: ['slant'],
  ...slantStory,
  beforeEach: () => {
    writeText.mockClear()
    return clipboard(writeText)
  },
  args: { label: 'Response body', data: payload, onExpandedChange: fn(), onCopy: fn() },
} satisfies Meta<typeof JsonTree>
export default meta
type Story = StoryObj<typeof meta>

// The menu is portaled to the end of the body, so it is found on the whole page.
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body)
const items = (scope: HTMLElement) => Array.from(scope.querySelectorAll<HTMLElement>('[role="treeitem"]'))
// A row by its path (the item's id), or null while it isn't rendered.
const query = (scope: HTMLElement, path: string) => items(scope).find(item => item.dataset.value === path) ?? null
const node = (scope: HTMLElement, path: string) => {
  const found = query(scope, path)
  if (!found) throw new Error(`No row at ${path}.`)
  return found
}
// The ids of the rendered (visible) rows, and the rows in the tab order.
const shown = (scope: HTMLElement) => items(scope).map(item => item.dataset.value)
const stops = (scope: HTMLElement) => items(scope).filter(item => item.tabIndex === 0)
const part = (scope: HTMLElement, path: string, selector: string) => node(scope, path).querySelector(`:scope > .sl-tree-row ${selector}`) as HTMLElement
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const lastWrite = () => writeText.mock.calls.at(-1)?.[0]

// Right-clicks `target` the way a mouse does: the press focuses what it hits,
// then contextmenu fires at the point.
async function rightClick(target: HTMLElement) {
  const box = target.getBoundingClientRect()
  await userEvent.pointer({ keys: '[MouseRight]', target, coords: { clientX: box.left + 4, clientY: box.top + box.height / 2 } })
}

// The root opens to its children; it reads as its size, each child as its
// key and value. JSON reads left to right on any page.
export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole('tree', { name: 'Response body' })
    await expect(shown(tree)).toEqual(rootPaths)
    await expect(node(tree, '$')).toHaveAttribute('aria-expanded', 'true')
    await expect(node(tree, '$')).not.toHaveAttribute('aria-label')
    await expect(part(tree, '$', '.sl-json-key')).toBeNull()
    await expect(part(tree, '$', '.sl-json-count')).toHaveTextContent('8 keys')
    await expect(part(tree, '$', '.sl-json-brackets')).toHaveAttribute('aria-hidden', 'true')
    await expect(part(tree, '$.status', '.sl-json-key')).toHaveTextContent('status')
    await expect(part(tree, '$.status', '.sl-json-value')).toHaveTextContent('"succeeded"')
    await expect(part(tree, '$.user', '.sl-json-count')).toHaveTextContent('3 keys')
    await expect(tree).toHaveAttribute('dir', 'ltr')
    await expect(tree).toHaveClass('sl-tree', 'sl-json-tree')
    await expect(stops(tree)).toEqual([node(tree, '$')])
    await expect(tree.querySelectorAll('[aria-selected="true"]')).toHaveLength(0)
  },
}

const others = { when: new Date('2026-10-31T12:00:00Z'), big: 12n, missing: undefined, 'first name': 'Ada', '': 'blank', list: [1, 2, 3] }

// Values take the code-token colours: strings with their quotes, numbers,
// and true, false and null as keywords. A closed object or array shows its
// brackets and its size, muted; an empty one can't open. A Date shows as its
// toJSON string, a bigint with its n, undefined as a keyword. Keys that
// aren't identifiers are quoted. A primitive root is a single row.
export const TypedValues: Story = {
  name: 'Typed values',
  render: args => <Stack gap={12}>
    <JsonTree {...args} />
    <JsonTree label="Other values" data={others} />
    <JsonTree label="Count" data={42} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const tree = canvas.getByRole('tree', { name: 'Response body' })
    const value = (path: string) => part(tree, path, '.sl-json-value')
    const typed = async (path: string, token: string, text: string) => {
      await expect(value(path)).toHaveAttribute('data-token', token)
      await expect(value(path)).toHaveClass('sl-code-token')
      await expect(value(path)).toHaveTextContent(text)
    }
    await typed('$.status', 'string', '"succeeded"')
    await typed('$.attempts', 'number', '3')
    await typed('$.cached', 'keyword', 'false')
    await typed('$.error', 'keyword', 'null')
    await expect(part(tree, '$.status', '.sl-json-key')).toHaveTextContent('status')
    await expect(getComputedStyle(value('$.status')).color).not.toBe(getComputedStyle(value('$.attempts')).color)
    await expect(node(tree, '$.status')).toHaveAttribute('data-type', 'string')

    await expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'false')
    await expect(part(tree, '$.user', '.sl-json-brackets')).toHaveTextContent('{…}')
    await expect(part(tree, '$.user', '.sl-json-count')).toHaveTextContent('3 keys')
    await expect(part(tree, '$.steps', '.sl-json-brackets')).toHaveTextContent('[…]')
    await expect(part(tree, '$.steps', '.sl-json-count')).toHaveTextContent('2 items')
    await expect(node(tree, '$.steps')).toHaveAttribute('data-type', 'array')
    await expect(part(tree, '$.empty', '.sl-json-brackets')).toHaveTextContent('{}')
    await expect(part(tree, '$.empty', '.sl-json-count')).toHaveTextContent('0 keys')
    await expect(node(tree, '$.empty')).not.toHaveAttribute('aria-expanded')
    const muted = getComputedStyle(part(tree, '$.user', '.sl-json-count')).color
    await expect(getComputedStyle(part(tree, '$.user', '.sl-json-key')).color).not.toBe(muted)

    const other = canvas.getByRole('tree', { name: 'Other values' })
    const reads = async (path: string, key: string, text: string, token: string) => {
      await expect(part(other, path, '.sl-json-key')).toHaveTextContent(key)
      await expect(part(other, path, '.sl-json-value')).toHaveTextContent(text)
      await expect(part(other, path, '.sl-json-value')).toHaveAttribute('data-token', token)
    }
    await reads('$.when', 'when', '"2026-10-31T12:00:00.000Z"', 'string')
    await reads('$.big', 'big', '12n', 'number')
    await reads('$.missing', 'missing', 'undefined', 'keyword')
    await reads('$["first name"]', '"first name"', '"Ada"', 'string')
    await reads('$[""]', '""', '"blank"', 'string')
    await expect(part(other, '$.list', '.sl-json-count')).toHaveTextContent('3 items')

    const count = canvas.getByRole('tree', { name: 'Count' })
    await expect(shown(count)).toEqual(['$'])
    await expect(part(count, '$', '.sl-json-value')).toHaveTextContent('42')
    await expect(part(count, '$', '.sl-json-value')).toHaveAttribute('data-token', 'number')
    await expect(node(count, '$')).not.toHaveAttribute('aria-expanded')
  },
}

// defaultExpandDepth opens that many levels: 0 the root row alone, 2 the
// root's children too. defaultExpanded replaces it.
export const ExpandDepth: Story = {
  name: 'Expand depth',
  render: args => <Stack gap={12}>
    <JsonTree {...args} label="Depth 0" defaultExpandDepth={0} />
    <JsonTree {...args} label="Depth 2" defaultExpandDepth={2} />
    <JsonTree {...args} label="Chosen paths" defaultExpandDepth={0} defaultExpanded={['$', '$.steps', '$.steps[1]']} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const none = canvas.getByRole('tree', { name: 'Depth 0' })
    await expect(shown(none)).toEqual(['$'])
    await expect(node(none, '$')).toHaveAttribute('aria-expanded', 'false')
    await expect(part(none, '$', '.sl-json-brackets')).toHaveTextContent('{…}')
    const two = canvas.getByRole('tree', { name: 'Depth 2' })
    await expect(shown(two)).toEqual([
      '$', '$.id', '$.status', '$.attempts', '$.cached', '$.error',
      '$.user', '$.user.name', '$.user["first name"]', '$.user.tags',
      '$.steps', '$.steps[0]', '$.steps[1]', '$.empty',
    ])
    await expect(node(two, '$.user.tags')).toHaveAttribute('aria-expanded', 'false')
    await expect(node(two, '$.user.name')).toHaveAttribute('aria-level', '3')
    const chosen = canvas.getByRole('tree', { name: 'Chosen paths' })
    await expect(shown(chosen)).toEqual([...rootPaths.slice(0, 8), '$.steps[0]', '$.steps[1]', '$.steps[1].name', '$.steps[1].ms', '$.empty'])
  },
}

// Up and Down walk the visible rows without wrapping, Home and End jump, and
// the one tab stop moves with focus. Nothing is ever selected.
export const ArrowKeys: Story = {
  name: 'Up, Down, Home and End',
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole('tree')
    node(tree, '$').focus()
    await press('{ArrowDown}')
    await waitFor(() => expect(node(tree, '$.id')).toHaveFocus())
    await press('{ArrowDown}{ArrowDown}')
    await waitFor(() => expect(node(tree, '$.attempts')).toHaveFocus())
    await press('{ArrowUp}')
    await waitFor(() => expect(node(tree, '$.status')).toHaveFocus())
    await press('{End}')
    await waitFor(() => expect(node(tree, '$.empty')).toHaveFocus())
    await press('{ArrowDown}')
    await waitFor(() => expect(node(tree, '$.empty')).toHaveFocus())
    await expect(stops(tree)).toEqual([node(tree, '$.empty')])
    await press('{Home}')
    await waitFor(() => expect(node(tree, '$')).toHaveFocus())
    await press('{ArrowUp}')
    await waitFor(() => expect(node(tree, '$')).toHaveFocus())
    await expect(tree.querySelectorAll('[aria-selected="true"]')).toHaveLength(0)
  },
}

// Right opens a closed object, then enters it; Left closes an open one, then
// climbs to its parent. On a value or an empty object they do nothing.
export const RightAndLeft: Story = {
  name: 'Right and Left',
  play: async ({ canvasElement, args }) => {
    const tree = within(canvasElement).getByRole('tree')
    node(tree, '$.user').focus()
    await press('{ArrowRight}')
    await waitFor(() => expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'true'))
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['$', '$.user'])
    await expect(node(tree, '$.user')).toHaveFocus()
    await press('{ArrowRight}')
    await waitFor(() => expect(node(tree, '$.user.name')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(node(tree, '$.user.name')).toHaveFocus())
    await press('{ArrowLeft}')
    await waitFor(() => expect(node(tree, '$.user')).toHaveFocus())
    await press('{ArrowLeft}')
    await waitFor(() => expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'false'))
    await expect(query(tree, '$.user.name')).toBeNull()
    await press('{End}{ArrowRight}')
    await waitFor(() => expect(node(tree, '$.empty')).toHaveFocus())
    await expect(node(tree, '$.empty')).not.toHaveAttribute('aria-expanded')
    await press('{ArrowLeft}')
    await waitFor(() => expect(node(tree, '$')).toHaveFocus())
    await press('{ArrowLeft}')
    await waitFor(() => expect(shown(tree)).toEqual(['$']))
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith([])
  },
}

// Enter, Space and a click on the row open or close it (the chevron too,
// once per click); on a value they only focus it. Tree's selection stays empty.
export const EnterSpaceAndClicks: Story = {
  name: 'Enter, Space and clicks',
  play: async ({ canvasElement, args }) => {
    const tree = within(canvasElement).getByRole('tree')
    node(tree, '$.user').focus()
    await press('{Enter}')
    await waitFor(() => expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'true'))
    await press(' ')
    await waitFor(() => expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'false'))
    await realClick(part(tree, '$.steps', '.sl-json-key'))
    await waitFor(() => expect(node(tree, '$.steps')).toHaveAttribute('aria-expanded', 'true'))
    await expect(node(tree, '$.steps')).toHaveFocus()
    await realClick(part(tree, '$.steps', '.sl-tree-twisty'))
    await waitFor(() => expect(node(tree, '$.steps')).toHaveAttribute('aria-expanded', 'false'))
    await realClick(part(tree, '$.id', '.sl-json-key'))
    await waitFor(() => expect(node(tree, '$.id')).toHaveFocus())
    await press('{Enter}')
    await expect(args.onExpandedChange).toHaveBeenCalledTimes(4)
    await expect(tree.querySelectorAll('[aria-selected="true"]')).toHaveLength(0)
    await parkPointer()
  },
}

// Typing jumps to the next visible row whose key starts with the letters.
export const Typeahead: Story = {
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole('tree')
    node(tree, '$').focus()
    await press('u')
    await waitFor(() => expect(node(tree, '$.user')).toHaveFocus())
    await pause(600)
    await press('c')
    await waitFor(() => expect(node(tree, '$.cached')).toHaveFocus())
    await pause(600)
    await press('em')
    await waitFor(() => expect(node(tree, '$.empty')).toHaveFocus())
  },
}

// The ⋯ button opens the row's menu below it, on its first item, without
// opening or closing the row. Each copy writes its text, calls onCopy and
// returns focus to the row; a second press on the button closes the menu.
export const MenuByPointer: Story = {
  name: 'Menu by pointer',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement), body = page(canvasElement)
    const tree = canvas.getByRole('tree')
    const button = part(tree, '$.status', '.sl-json-actions')
    await expect(button).toHaveAccessibleName('Row actions')
    await expect(button).toHaveAttribute('tabindex', '-1')
    await expect(button).toHaveAttribute('aria-haspopup', 'menu')
    await realClick(button)
    const menu = await body.findByRole('menu', { name: 'Row actions' })
    await expect(canvasElement).not.toContainElement(menu)
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Copy value' })).toHaveFocus())
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(button).toHaveAttribute('aria-controls', menu.id)
    await expect(menu.getBoundingClientRect().top).toBeGreaterThanOrEqual(button.getBoundingClientRect().bottom)
    await expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Copy value', 'Copy path', 'Copy JSON'])
    await realClick(within(menu).getByRole('menuitem', { name: 'Copy value' }))
    await waitFor(() => expect(args.onCopy).toHaveBeenCalledWith('value', 'succeeded'))
    await expect(writeText).toHaveBeenLastCalledWith('succeeded')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(node(tree, '$.status')).toHaveFocus()
    await expect(button).toHaveAttribute('aria-expanded', 'false')

    const user = part(tree, '$.user', '.sl-json-actions')
    await realClick(user)
    await realClick(await body.findByRole('menuitem', { name: 'Copy JSON' }))
    await waitFor(() => expect(lastWrite()).toBe(JSON.stringify(payload.user, null, 2)))
    await expect(args.onCopy).toHaveBeenLastCalledWith('json', JSON.stringify(payload.user, null, 2))
    await expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'false')
    await expect(node(tree, '$.user')).toHaveFocus()
    await realClick(user)
    await realClick(await body.findByRole('menuitem', { name: 'Copy path' }))
    await waitFor(() => expect(lastWrite()).toBe('$.user'))

    await realClick(user)
    await body.findByRole('menu')
    await realClick(user)
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await expect(node(tree, '$.user')).toHaveFocus()
    await expect(writeText).toHaveBeenCalledTimes(3)
    await parkPointer()
  },
}

// Shift+F10 and the menu key open the focused row's menu on its first item;
// the arrows, Home and End move in it, Enter copies, and Escape closes it
// without copying. Focus returns to the row each time. A contextmenu event
// right after the key (some platforms send both) moves nothing.
export const MenuByKeyboard: Story = {
  name: 'Menu by Shift+F10 and the menu key',
  play: async ({ canvasElement, args }) => {
    const tree = within(canvasElement).getByRole('tree'), body = page(canvasElement)
    const row = node(tree, '$.status')
    row.focus()
    await press('{Shift>}{F10}{/Shift}')
    const menu = await body.findByRole('menu', { name: 'Row actions' })
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Copy value' })).toHaveFocus())
    await press('{ArrowDown}')
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Copy path' })).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(lastWrite()).toBe('$.status'))
    await expect(args.onCopy).toHaveBeenLastCalledWith('path', '$.status')
    await expect(body.queryByRole('menu')).toBeNull()
    await expect(row).toHaveFocus()

    await press('{ContextMenu}')
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Copy value' })).toHaveFocus())
    await press('{End}')
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Copy JSON' })).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(lastWrite()).toBe('"succeeded"'))
    await expect(row).toHaveFocus()

    await press('{Shift>}{F10}{/Shift}')
    await waitFor(() => expect(body.getByRole('menuitem', { name: 'Copy value' })).toHaveFocus())
    await press('{Home}{Enter}')
    await waitFor(() => expect(lastWrite()).toBe('succeeded'))
    await expect(row).toHaveFocus()

    await press('{Shift>}{F10}{/Shift}')
    await body.findByRole('menu')
    await press('{Escape}')
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await expect(row).toHaveFocus()
    await expect(writeText).toHaveBeenCalledTimes(3)

    await expect(fireEvent.keyDown(row, { key: 'F10', shiftKey: true })).toBe(false)
    const opened = await body.findByRole('menu')
    await expect(fireEvent.contextMenu(row, { clientX: 1, clientY: 1 })).toBe(false)
    await expect(body.getByRole('menu')).toBe(opened)
    await press('{Escape}')
    await waitFor(() => expect(row).toHaveFocus())
  },
}

// A right-click on a row opens the same menu, focused on the row.
export const RightClick: Story = {
  name: 'Right-click',
  play: async ({ canvasElement, args }) => {
    const tree = within(canvasElement).getByRole('tree'), body = page(canvasElement)
    await rightClick(part(tree, '$.attempts', '.sl-json-key'))
    const menu = await body.findByRole('menu', { name: 'Row actions' })
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Copy value' })).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(args.onCopy).toHaveBeenLastCalledWith('value', '3'))
    await expect(node(tree, '$.attempts')).toHaveFocus()
    await parkPointer()
  },
}

// Paths are JSONPath-like from the root: dots for identifiers, brackets and
// quotes for any other key, brackets for indexes. Copy value writes a string
// without its quotes, anything else as compact JSON.
export const Paths: Story = {
  args: { defaultExpanded: ['$', '$.user', '$.user.tags', '$.steps'] },
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole('tree'), body = page(canvasElement)
    const copyFrom = async (path: string, item: 'Copy value' | 'Copy path') => {
      node(tree, path).focus()
      await press('{Shift>}{F10}{/Shift}')
      await waitFor(() => expect(body.getByRole('menuitem', { name: 'Copy value' })).toHaveFocus())
      if (item === 'Copy path') await press('{ArrowDown}')
      await press('{Enter}')
      await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
      await waitFor(() => expect(writeText).toHaveBeenCalled())
      const text = lastWrite()
      writeText.mockClear()
      return text
    }
    await expect(await copyFrom('$', 'Copy path')).toBe('$')
    await expect(await copyFrom('$.user["first name"]', 'Copy path')).toBe('$.user["first name"]')
    await expect(await copyFrom('$.user.tags[2]', 'Copy path')).toBe('$.user.tags[2]')
    await expect(await copyFrom('$.steps[1]', 'Copy path')).toBe('$.steps[1]')
    await expect(await copyFrom('$.user.tags', 'Copy value')).toBe('["admin","ops","beta"]')
    await expect(await copyFrom('$.user["first name"]', 'Copy value')).toBe('Ada Lovelace')
    await expect(await copyFrom('$.error', 'Copy value')).toBe('null')
  },
}

const big = Array.from({ length: 320 }, (_, index) => index * 10)

// Past pageSize children, a last row shows the next page on Enter, Space or a
// click, and focus moves to the first row it added. An object pages the same way.
export const Paging: Story = {
  name: 'Paging past 100',
  render: args => <Stack gap={12}>
    <JsonTree {...args} label="Samples" data={big} />
    <JsonTree {...args} label="Letters" data={{ a: 1, b: 2, c: 3, d: 4, e: 5 }} pageSize={2} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const tree = canvas.getByRole('tree', { name: 'Samples' })
    const more = () => query(tree, '$#more')
    await expect(items(tree)).toHaveLength(102)
    await expect(query(tree, '$[99]')).not.toBeNull()
    await expect(query(tree, '$[100]')).toBeNull()
    await expect(more()).toHaveAccessibleName('Show 100 more of 220')
    await expect(more()).toHaveAttribute('aria-level', '2')
    node(tree, '$').focus()
    await press('{End}')
    await waitFor(() => expect(more()).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(node(tree, '$[100]')).toHaveFocus())
    await expect(items(tree)).toHaveLength(202)
    await expect(more()).toHaveAccessibleName('Show 100 more of 120')
    await press('{End}')
    await waitFor(() => expect(more()).toHaveFocus())
    await press(' ')
    await waitFor(() => expect(node(tree, '$[200]')).toHaveFocus())
    await expect(more()).toHaveAccessibleName('Show 20 more of 20')
    await realClick(more() as HTMLElement)
    await waitFor(() => expect(node(tree, '$[300]')).toHaveFocus())
    await expect(more()).toBeNull()
    await expect(items(tree)).toHaveLength(321)
    await expect(part(tree, '$[319]', '.sl-json-key')).toHaveTextContent('319')
    await expect(part(tree, '$[319]', '.sl-json-key')).toHaveAttribute('data-index')
    await expect(part(tree, '$[319]', '.sl-json-value')).toHaveTextContent('3190')

    // A "show more" row has no ⋯ button and no menu.
    const letters = canvas.getByRole('tree', { name: 'Letters' })
    const next = () => query(letters, '$#more')
    await expect(shown(letters)).toEqual(['$', '$.a', '$.b', '$#more'])
    await expect(next()).toHaveAccessibleName('Show 2 more of 3')
    await expect(next()?.querySelector('.sl-json-actions')).toBeNull()
    next()?.focus()
    await press('{Shift>}{F10}{/Shift}')
    await expect(page(canvasElement).queryByRole('menu')).toBeNull()
    await press('{Enter}')
    await waitFor(() => expect(node(letters, '$.c')).toHaveFocus())
    await expect(next()).toHaveAccessibleName('Show 1 more of 1')
    await press('{End}{Enter}')
    await waitFor(() => expect(node(letters, '$.e')).toHaveFocus())
    await expect(shown(letters)).toEqual(['$', '$.a', '$.b', '$.c', '$.d', '$.e'])
    await parkPointer()
  },
}

// Controlled: the tree shows the paths it's given, follows them when they
// change from outside, and only asks for changes.
function ControlledTree(args: JsonTreeProps) {
  const [expanded, setExpanded] = useState(['$'])
  return <Stack gap={12}>
    <JsonTree {...args} expanded={expanded} onExpandedChange={paths => { setExpanded(paths); args.onExpandedChange?.(paths) }} />
    <Row>
      <Button onClick={() => setExpanded(['$', '$.user'])}>Open user</Button>
      <Button onClick={() => setExpanded([])}>Close all</Button>
    </Row>
  </Stack>
}

export const Controlled: Story = {
  render: args => <ControlledTree {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const tree = canvas.getByRole('tree')
    await expect(shown(tree)).toEqual(rootPaths)
    await realClick(canvas.getByRole('button', { name: 'Open user' }))
    await waitFor(() => expect(query(tree, '$.user.name')).not.toBeNull())
    await expect(args.onExpandedChange).not.toHaveBeenCalled()
    node(tree, '$.steps').focus()
    await press('{ArrowRight}')
    await waitFor(() => expect(query(tree, '$.steps[0]')).not.toBeNull())
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['$', '$.user', '$.steps'])
    await realClick(canvas.getByRole('button', { name: 'Close all' }))
    await waitFor(() => expect(shown(tree)).toEqual(['$']))
    await expect(args.onExpandedChange).toHaveBeenCalledTimes(1)
    await parkPointer()
  },
}

// Controlled by a parent that never updates: the tree asks, and stays as it's told.
export const ControlledRefusing: Story = {
  name: 'Controlled, changes refused',
  args: { expanded: ['$'] },
  play: async ({ canvasElement, args }) => {
    const tree = within(canvasElement).getByRole('tree')
    node(tree, '$.user').focus()
    await press('{ArrowRight}')
    await waitFor(() => expect(args.onExpandedChange).toHaveBeenLastCalledWith(['$', '$.user']))
    await expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'false')
    await press('{Enter}')
    await waitFor(() => expect(args.onExpandedChange).toHaveBeenCalledTimes(2))
    await expect(query(tree, '$.user.name')).toBeNull()
  },
}

// Uncontrolled: the tree starts from defaultExpanded, keeps its own state and reports every change.
export const Uncontrolled: Story = {
  args: { defaultExpanded: ['$', '$.steps'] },
  play: async ({ canvasElement, args }) => {
    const tree = within(canvasElement).getByRole('tree')
    await expect(query(tree, '$.steps[1]')).not.toBeNull()
    node(tree, '$.user').focus()
    await press('{ArrowRight}')
    await waitFor(() => expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'true'))
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['$', '$.steps', '$.user'])
    await press('{Enter}')
    await waitFor(() => expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'false'))
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['$', '$.steps'])
  },
}

// copyable={false}: no ⋯ buttons, and the menu keys and right-clicks are the browser's.
export const NotCopyable: Story = {
  name: 'Not copyable',
  args: { copyable: false },
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole('tree')
    await expect(tree.querySelector('.sl-json-actions')).toBeNull()
    await expect(within(tree).queryByRole('button')).toBeNull()
    await expect(fireEvent.keyDown(node(tree, '$.status'), { key: 'F10', shiftKey: true })).toBe(true)
    await expect(fireEvent.contextMenu(node(tree, '$.status'))).toBe(true)
    await expect(page(canvasElement).queryByRole('menu')).toBeNull()
  },
}

const long = { summary: `The nightly run warmed the cache, then ${'built, tested and published every package, '.repeat(20)}and finished.`, [`a_key_that_is_far_too_long_${'x'.repeat(60)}`]: true }

// A row is one line: a long string or key ends in an ellipsis instead of wrapping.
export const LongValues: Story = {
  name: 'Long values',
  render: args => <div style={{ inlineSize: 320, maxInlineSize: '100%' }}><JsonTree {...args} data={long} /></div>,
  play: async ({ canvasElement }) => {
    const tree = within(canvasElement).getByRole('tree')
    const value = part(tree, '$.summary', '.sl-json-value')
    await expect(getComputedStyle(value).textOverflow).toBe('ellipsis')
    await expect(value.scrollWidth).toBeGreaterThan(value.clientWidth)
    const row = node(tree, '$.summary').querySelector('.sl-tree-row') as HTMLElement
    await expect(row.getBoundingClientRect().height).toBe(Number.parseFloat(getComputedStyle(tree).getPropertyValue('--sl-control-sm')))
    await expect(value.textContent?.length).toBeLessThanOrEqual(403)
    await expect(value.textContent?.endsWith('…"')).toBe(true)
    const key = Object.keys(long)[1]
    const keyed = part(tree, `$.${key}`, '.sl-json-key')
    await expect(keyed.scrollWidth).toBeGreaterThan(keyed.clientWidth)
    await expect(tree.scrollWidth).toBeLessThanOrEqual(tree.clientWidth)
  },
}

// Right to left: JSON still reads left to right, so the tree keeps its
// direction (Right opens, children indent to the right); the menu follows the page.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><JsonTree {...args} /></Slant>,
  play: async ({ canvasElement, args }) => {
    const tree = within(canvasElement).getByRole('tree'), body = page(canvasElement)
    await expect(getComputedStyle(tree).direction).toBe('ltr')
    node(tree, '$.user').focus()
    await press('{ArrowRight}')
    await waitFor(() => expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'true'))
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(['$', '$.user'])
    const left = (path: string) => part(tree, path, '.sl-json-key').getBoundingClientRect().left
    await expect(left('$.user.name')).toBeGreaterThan(left('$.user'))
    await press('{ArrowLeft}')
    await waitFor(() => expect(node(tree, '$.user')).toHaveAttribute('aria-expanded', 'false'))
    await press('{Shift>}{F10}{/Shift}')
    const menu = await body.findByRole('menu', { name: 'Row actions' })
    await expect(getComputedStyle(menu).direction).toBe('rtl')
    await press('{Escape}')
    await waitFor(() => expect(node(tree, '$.user')).toHaveFocus())
  },
}

const treeRef = createRef<HTMLUListElement>()

// The ref, className, style and other attributes reach the role="tree" list;
// size="md" takes the md row height and type.
export const RefAndAttributes: Story = {
  name: 'Ref, attributes and size',
  render: args => <Stack gap={12}>
    <JsonTree {...args} ref={treeRef} className="example-json" data-testid="json" style={{ maxInlineSize: 480 }} />
    <JsonTree {...args} label="Medium" size="md" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const tree = canvas.getByTestId('json')
    await expect(treeRef.current).toBe(tree)
    await expect(tree).toHaveAttribute('role', 'tree')
    await expect(tree).toHaveClass('sl-tree', 'sl-json-tree', 'example-json')
    await expect(tree.style.maxInlineSize).toBe('480px')
    await expect(tree).toHaveAttribute('data-size', 'sm')
    const medium = canvas.getByRole('tree', { name: 'Medium' })
    await expect(medium).toHaveAttribute('data-size', 'md')
    const height = (scope: HTMLElement) => (node(scope, '$.id').querySelector('.sl-tree-row') as HTMLElement).getBoundingClientRect().height
    const token = (name: string) => Number.parseFloat(getComputedStyle(tree).getPropertyValue(name))
    await expect(height(tree)).toBe(token('--sl-control-sm'))
    await expect(height(medium)).toBe(token('--sl-control-md'))
    await expect(Number.parseFloat(getComputedStyle(medium).fontSize)).toBeGreaterThan(Number.parseFloat(getComputedStyle(tree).fontSize))
  },
}

export const DocsDemo = docsDemo('json-tree')
