import type { Meta, StoryObj } from '@storybook/react-vite'
import { DocumentTabs, FileIcon, FileTextIcon, Slant, Text, type DocumentTab, type DocumentTabsProps } from '@tutn/slant'
import { createRef, useRef, useState } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { inVitest, press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const files: DocumentTab[] = [
  { id: 'readme', label: 'README.md', icon: <FileTextIcon size={14} />, description: 'docs/README.md' },
  { id: 'app', label: 'App.tsx', icon: <FileIcon size={14} />, dirty: true },
  { id: 'tabs', label: 'DocumentTabs.tsx', icon: <FileIcon size={14} /> },
  { id: 'styles', label: 'navigation.css', icon: <FileIcon size={14} /> },
]
const many: DocumentTab[] = Array.from({ length: 8 }, (_, index) => ({
  id: `chapter-${index + 1}`, label: `Chapter ${index + 1}.md`, description: `book/chapter-${index + 1}.md`,
}))

const meta = {
  title: 'Slant/Navigation/DocumentTabs',
  component: DocumentTabs,
  tags: ['slant'],
  ...slantStory,
  args: { items: files, label: 'Open files', onValueChange: fn(), onClose: fn(), onAdd: fn(), onReorder: fn() },
} satisfies Meta<typeof DocumentTabs>
export default meta
type Story = StoryObj<typeof meta>

const move = <T,>(list: readonly T[], from: number, to: number) => {
  const next = list.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

type WorkspaceProps = DocumentTabsProps & {
  /** Leaves the selection to DocumentTabs (defaultValue) instead of holding it here. */
  uncontrolled?: boolean
  /** Renders without a panel. */
  bare?: boolean
  width?: number
}

// An editor's tab strip as an app would wire it: the app owns the files and
// carries out every close, reorder and add, reporting each to the spies.
function Workspace({ items: initial, uncontrolled, bare, width, value: start, defaultValue, onValueChange, onClose, onReorder, onAdd, ...rest }: WorkspaceProps) {
  const [items, setItems] = useState(initial)
  const [value, setValue] = useState<string | null>(start ?? defaultValue ?? initial.find(item => !item.disabled)?.id ?? null)
  const count = useRef(0)
  const choose = (id: string) => { onValueChange?.(id); setValue(id) }
  const shown = items.find(item => item.id === value)
  return <div style={width ? { width } : undefined}>
    <DocumentTabs {...rest} items={items}
      {...uncontrolled ? { defaultValue, onValueChange: choose } : { value, onValueChange: choose }}
      onClose={onClose && (id => { onClose(id); setItems(list => list.filter(item => item.id !== id)) })}
      onReorder={onReorder && ((from, to) => { onReorder(from, to); setItems(list => move(list, from, to)) })}
      onAdd={onAdd && (() => {
        onAdd()
        count.current += 1
        const id = `untitled-${count.current}`
        setItems(list => [...list, { id, label: `Untitled ${count.current}` }])
        setValue(id)
      })}>
      {bare ? undefined : <Text>{shown ? <>Editing {shown.label}.</> : 'No file open.'}</Text>}
    </DocumentTabs>
  </div>
}

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// A tab by its label; a dirty tab's name ends with "Unsaved changes".
const tabNamed = (root: HTMLElement, label: string) =>
  within(root).getByRole('tab', { name: new RegExp(`^${literal(label)}( ?, Unsaved changes)?$`) })
const labels = (root: HTMLElement) =>
  within(root).getAllByRole('tab').map(tab => tab.querySelector('.sl-document-tab-label')?.textContent)
const holder = (tab: HTMLElement) => tab.parentElement as HTMLElement
const closeOf = (tab: HTMLElement) => holder(tab).querySelector<HTMLButtonElement>('.sl-document-tab-close')
const announced = (canvasElement: HTMLElement) => canvasElement.querySelector('[data-sl-announcer="polite"]')?.textContent
const tabStops = (root: HTMLElement) => within(root).getAllByRole('tab').filter(tab => tab.tabIndex === 0)
const center = (element: Element) => {
  const box = element.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}
const pointer = (target: Element, type: 'pointerdown' | 'pointermove' | 'pointerup', x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, {
    pointerId: 1, pointerType: 'mouse', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1,
    clientX: x, clientY: y, bubbles: true, cancelable: true,
  }))

// The real pointer, in the vitest run: hover, and a drag from one element to another.
async function realHover(element: Element) {
  if (!inVitest()) return userEvent.hover(element)
  const { userEvent: browser } = await import('vitest/browser')
  await browser.hover(element)
}
async function realDrag(source: Element, target: Element) {
  if (!inVitest()) {
    const from = center(source), to = center(target)
    pointer(source, 'pointerdown', from.x, from.y)
    pointer(source, 'pointermove', to.x, to.y)
    pointer(source, 'pointerup', to.x, to.y)
    return
  }
  const { userEvent: browser } = await import('vitest/browser')
  await browser.dragAndDrop(source, target)
}

// The tab strip with a panel: a named tablist, the first tab selected and the
// only tab stop, and the panel labelled by it.
export const Playground: Story = {
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const tablist = canvas.getByRole('tablist', { name: 'Open files' })
    await expect(tablist).toHaveAttribute('aria-orientation', 'horizontal')
    await expect(within(tablist).getAllByRole('tab')).toHaveLength(4)
    const readme = tabNamed(canvasElement, 'README.md')
    await expect(readme).toHaveAttribute('aria-selected', 'true')
    await expect(tabStops(canvasElement)).toEqual([readme])
    await expect(canvas.getByRole('tabpanel', { name: 'README.md' })).toHaveTextContent('Editing README.md.')
    await expect(canvas.getByRole('button', { name: 'New tab' })).toBeInTheDocument()
  },
}

// A click selects; the tab stop and the panel follow.
export const ClickSelects: Story = {
  name: 'Click selects',
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const tabs = tabNamed(canvasElement, 'DocumentTabs.tsx')
    await realClick(tabs)
    await waitFor(() => expect(tabs).toHaveAttribute('aria-selected', 'true'))
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
    await expect(args.onValueChange).toHaveBeenLastCalledWith('tabs')
    await expect(tabNamed(canvasElement, 'README.md')).toHaveAttribute('aria-selected', 'false')
    await expect(tabStops(canvasElement)).toEqual([tabs])
    await expect(canvas.getByRole('tabpanel', { name: 'DocumentTabs.tsx' })).toHaveTextContent('Editing DocumentTabs.tsx.')
    // A click on the selected tab changes nothing.
    await realClick(tabs)
    await expect(args.onValueChange).toHaveBeenCalledTimes(1)
  },
}

// Manual activation: the arrows only move focus, wrapping at both ends; Home
// and End jump; Enter and Space select the focused tab.
export const ArrowsMoveFocus: Story = {
  name: 'Arrows move focus, Enter and Space select',
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement, args }) => {
    const readme = tabNamed(canvasElement, 'README.md')
    readme.focus()
    await press('{ArrowRight}')
    await waitFor(() => expect(tabNamed(canvasElement, 'App.tsx')).toHaveFocus())
    await expect(readme).toHaveAttribute('aria-selected', 'true')
    await press('{ArrowRight}')
    await press('{ArrowRight}')
    await waitFor(() => expect(tabNamed(canvasElement, 'navigation.css')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(readme).toHaveFocus())
    await press('{ArrowLeft}')
    await waitFor(() => expect(tabNamed(canvasElement, 'navigation.css')).toHaveFocus())
    await press('{Home}')
    await waitFor(() => expect(readme).toHaveFocus())
    await press('{End}')
    await waitFor(() => expect(tabNamed(canvasElement, 'navigation.css')).toHaveFocus())
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(readme).toHaveAttribute('aria-selected', 'true')

    await press('{Enter}')
    await waitFor(() => expect(tabNamed(canvasElement, 'navigation.css')).toHaveAttribute('aria-selected', 'true'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('styles')
    await press('{ArrowLeft}')
    await waitFor(() => expect(tabNamed(canvasElement, 'DocumentTabs.tsx')).toHaveFocus())
    await press(' ')
    await waitFor(() => expect(tabNamed(canvasElement, 'DocumentTabs.tsx')).toHaveAttribute('aria-selected', 'true'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('tabs')
    await expect(args.onValueChange).toHaveBeenCalledTimes(2)
  },
}

// Delete closes the focused tab, which the app then removes: focus moves to the
// tab that took its place (the next, else the previous) and the close is
// announced. Closing a tab that isn't selected leaves the selection alone.
export const DeleteCloses: Story = {
  name: 'Delete closes',
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement, args }) => {
    const app = tabNamed(canvasElement, 'App.tsx')
    await expect(app).toHaveAttribute('aria-keyshortcuts', 'Delete')
    app.focus()
    await press('{Delete}')
    await waitFor(() => expect(app).not.toBeInTheDocument())
    await expect(args.onClose).toHaveBeenCalledWith('app')
    await waitFor(() => expect(tabNamed(canvasElement, 'DocumentTabs.tsx')).toHaveFocus())
    await waitFor(() => expect(announced(canvasElement)).toBe('App.tsx closed'))
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(tabNamed(canvasElement, 'README.md')).toHaveAttribute('aria-selected', 'true')

    // The last tab has no next one: focus moves back to the previous tab.
    await press('{End}')
    await waitFor(() => expect(tabNamed(canvasElement, 'navigation.css')).toHaveFocus())
    await press('{Delete}')
    await waitFor(() => expect(labels(canvasElement)).toEqual(['README.md', 'DocumentTabs.tsx']))
    await waitFor(() => expect(tabNamed(canvasElement, 'DocumentTabs.tsx')).toHaveFocus())
    await waitFor(() => expect(announced(canvasElement)).toBe('navigation.css closed'))
  },
}

// Closing the selected tab selects its neighbour first (the next, else the
// previous), then asks the app to close it.
export const ClosingSelected: Story = {
  name: 'Closing the selected tab',
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement, args }) => {
    const readme = tabNamed(canvasElement, 'README.md')
    readme.focus()
    await press('{Delete}')
    await waitFor(() => expect(readme).not.toBeInTheDocument())
    const change = args.onValueChange as ReturnType<typeof fn>
    const close = args.onClose as ReturnType<typeof fn>
    await expect(change).toHaveBeenLastCalledWith('app')
    await expect(close).toHaveBeenLastCalledWith('readme')
    await expect(change.mock.invocationCallOrder[0]).toBeLessThan(close.mock.invocationCallOrder[0])
    const app = tabNamed(canvasElement, 'App.tsx')
    await expect(app).toHaveAttribute('aria-selected', 'true')
    await waitFor(() => expect(app).toHaveFocus())
    await expect(within(canvasElement).getByRole('tabpanel', { name: /^App\.tsx/ })).toHaveTextContent('Editing App.tsx.')

    // The last tab selected and closed: the previous one takes over.
    await realClick(tabNamed(canvasElement, 'navigation.css'))
    await waitFor(() => expect(tabNamed(canvasElement, 'navigation.css')).toHaveAttribute('aria-selected', 'true'))
    await press('{Delete}')
    await waitFor(() => expect(labels(canvasElement)).toEqual(['App.tsx', 'DocumentTabs.tsx']))
    await expect(change).toHaveBeenLastCalledWith('tabs')
    await expect(tabNamed(canvasElement, 'DocumentTabs.tsx')).toHaveAttribute('aria-selected', 'true')
    await waitFor(() => expect(tabNamed(canvasElement, 'DocumentTabs.tsx')).toHaveFocus())
  },
}

// A middle click closes a tab, and its mousedown is held back so the page
// doesn't start autoscrolling. Focus, elsewhere, stays where it was.
export const MiddleClickCloses: Story = {
  name: 'Middle click closes',
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement, args }) => {
    const readme = tabNamed(canvasElement, 'README.md')
    readme.focus()
    const styles = tabNamed(canvasElement, 'navigation.css')
    const down = new MouseEvent('mousedown', { button: 1, buttons: 4, bubbles: true, cancelable: true })
    styles.dispatchEvent(down)
    await expect(down.defaultPrevented).toBe(true)
    // A left mousedown is left alone (it focuses the tab, as a button does).
    const left = new MouseEvent('mousedown', { button: 0, buttons: 1, bubbles: true, cancelable: true })
    styles.dispatchEvent(left)
    await expect(left.defaultPrevented).toBe(false)
    readme.focus()
    styles.dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true }))
    await waitFor(() => expect(styles).not.toBeInTheDocument())
    await expect(args.onClose).toHaveBeenCalledWith('styles')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(readme).toHaveFocus()
    await waitFor(() => expect(announced(canvasElement)).toBe('navigation.css closed'))
  },
}

// The close control sits beside the tab: hidden from assistive technology and
// out of the tab order (Delete is the keyboard's close). It shows on the
// selected tab and on hover, a dirty tab keeping its dot there until hovered,
// and a press on it closes without selecting or moving focus.
export const CloseControl: Story = {
  name: 'Close control',
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement, args }) => {
    const readme = tabNamed(canvasElement, 'README.md')
    readme.focus()
    const styles = tabNamed(canvasElement, 'navigation.css')
    const close = closeOf(styles) as HTMLButtonElement
    await expect(close).toHaveAttribute('aria-hidden', 'true')
    await expect(close).toHaveAttribute('tabindex', '-1')
    await expect(close.parentElement).toBe(holder(styles))
    await expect(styles.contains(close)).toBe(false)
    await expect(getComputedStyle(closeOf(readme) as HTMLElement).visibility).toBe('visible')
    await expect(getComputedStyle(close).visibility).toBe('hidden')

    // A dirty tab: the dot, not the ×, until the pointer is over it.
    const app = tabNamed(canvasElement, 'App.tsx')
    const dot = holder(app).querySelector('.sl-document-tab-dirty') as HTMLElement
    await expect(dot).toHaveAttribute('aria-hidden', 'true')
    await expect(getComputedStyle(dot).visibility).toBe('visible')
    await expect(getComputedStyle(closeOf(app) as HTMLElement).visibility).toBe('hidden')
    await realHover(app)
    await waitFor(() => expect(getComputedStyle(closeOf(app) as HTMLElement).visibility).toBe('visible'))
    await expect(getComputedStyle(dot).visibility).toBe('hidden')

    await realHover(styles)
    await waitFor(() => expect(getComputedStyle(close).visibility).toBe('visible'))
    await realClick(close)
    await waitFor(() => expect(styles).not.toBeInTheDocument())
    await expect(args.onClose).toHaveBeenCalledWith('styles')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(readme).toHaveAttribute('aria-selected', 'true')
    await expect(readme).toHaveFocus()
  },
}

// closable: false, or no onClose: no close control, no Delete, no middle click.
export const NotClosable: Story = {
  name: 'Not closable',
  args: { items: [{ id: 'home', label: 'Home', closable: false }, ...files.slice(2)] },
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement, args }) => {
    const home = tabNamed(canvasElement, 'Home')
    await expect(closeOf(home)).toBeNull()
    await expect(home).not.toHaveAttribute('aria-keyshortcuts')
    home.focus()
    await press('{Delete}')
    home.dispatchEvent(new MouseEvent('auxclick', { button: 1, bubbles: true, cancelable: true }))
    await expect(args.onClose).not.toHaveBeenCalled()
    await expect(home).toBeInTheDocument()
    await expect(closeOf(tabNamed(canvasElement, 'DocumentTabs.tsx'))).not.toBeNull()
  },
}

export const WithoutOnClose: Story = {
  name: 'Without onClose',
  args: { onClose: undefined },
  play: async ({ canvasElement }) => {
    for (const tab of within(canvasElement).getAllByRole('tab')) {
      await expect(closeOf(tab)).toBeNull()
      await expect(tab).not.toHaveAttribute('aria-keyshortcuts')
    }
  },
}

// Alt+Left and Alt+Right move the focused tab one place, Alt+Home and Alt+End
// to either end. Focus stays on it, and the new place is announced.
export const KeyboardReorder: Story = {
  name: 'Alt+Arrow keys reorder',
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement, args }) => {
    const readme = tabNamed(canvasElement, 'README.md')
    readme.focus()
    await press('{Alt>}{ArrowRight}{/Alt}')
    await waitFor(() => expect(labels(canvasElement)).toEqual(['App.tsx', 'README.md', 'DocumentTabs.tsx', 'navigation.css']))
    await expect(args.onReorder).toHaveBeenLastCalledWith(0, 1)
    await waitFor(() => expect(readme).toHaveFocus())
    await waitFor(() => expect(announced(canvasElement)).toBe('README.md, moved to 2 of 4'))

    await press('{Alt>}{End}{/Alt}')
    await waitFor(() => expect(labels(canvasElement)).toEqual(['App.tsx', 'DocumentTabs.tsx', 'navigation.css', 'README.md']))
    await expect(args.onReorder).toHaveBeenLastCalledWith(1, 3)
    await waitFor(() => expect(readme).toHaveFocus())
    await waitFor(() => expect(announced(canvasElement)).toBe('README.md, moved to 4 of 4'))

    await press('{Alt>}{ArrowLeft}{/Alt}')
    await waitFor(() => expect(labels(canvasElement)).toEqual(['App.tsx', 'DocumentTabs.tsx', 'README.md', 'navigation.css']))
    await expect(args.onReorder).toHaveBeenLastCalledWith(3, 2)
    await waitFor(() => expect(readme).toHaveFocus())

    await press('{Alt>}{Home}{/Alt}')
    await waitFor(() => expect(labels(canvasElement)).toEqual(['README.md', 'App.tsx', 'DocumentTabs.tsx', 'navigation.css']))
    await expect(args.onReorder).toHaveBeenLastCalledWith(2, 0)
    await waitFor(() => expect(readme).toHaveFocus())
    await waitFor(() => expect(announced(canvasElement)).toBe('README.md, moved to 1 of 4'))

    // Already first: nothing moves. Selection never changed.
    await press('{Alt>}{ArrowLeft}{/Alt}')
    await expect(args.onReorder).toHaveBeenCalledTimes(4)
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await expect(readme).toHaveAttribute('aria-selected', 'true')
  },
}

// Without onReorder, Alt+Arrow keys do nothing and a drag doesn't start.
export const WithoutOnReorder: Story = {
  name: 'Without onReorder',
  args: { onReorder: undefined },
  play: async ({ canvasElement }) => {
    const readme = tabNamed(canvasElement, 'README.md')
    await expect(readme).not.toHaveAttribute('data-reorder-handle')
    readme.focus()
    await press('{Alt>}{ArrowRight}{/Alt}')
    await expect(labels(canvasElement)[0]).toBe('README.md')
    await expect(readme).toHaveFocus()
  },
}

// Dragging a tab moves it live as the pointer passes each neighbour's middle,
// and the new place is announced on release. Escape during a drag puts it back.
export const DragReorder: Story = {
  name: 'Drag reorders, Escape cancels',
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement, args }) => {
    const readme = tabNamed(canvasElement, 'README.md')
    await expect(readme).toHaveAttribute('data-reorder-handle')
    const start = center(readme)
    pointer(readme, 'pointerdown', start.x, start.y)
    await waitFor(() => expect(holder(readme)).toHaveAttribute('data-dragging'))
    const app = tabNamed(canvasElement, 'App.tsx').getBoundingClientRect()
    pointer(readme, 'pointermove', app.right - 4, start.y)
    await waitFor(() => expect(labels(canvasElement)).toEqual(['App.tsx', 'README.md', 'DocumentTabs.tsx', 'navigation.css']))
    await expect(args.onReorder).toHaveBeenLastCalledWith(0, 1)
    const tabs = tabNamed(canvasElement, 'DocumentTabs.tsx').getBoundingClientRect()
    pointer(readme, 'pointermove', tabs.right - 4, start.y)
    await waitFor(() => expect(labels(canvasElement)).toEqual(['App.tsx', 'DocumentTabs.tsx', 'README.md', 'navigation.css']))
    await expect(args.onReorder).toHaveBeenLastCalledWith(1, 2)
    pointer(readme, 'pointerup', tabs.right - 4, start.y)
    await waitFor(() => expect(holder(readme)).not.toHaveAttribute('data-dragging'))
    await waitFor(() => expect(announced(canvasElement)).toBe('README.md, moved to 3 of 4'))

    // Again, onto the last place, then Escape: back where the drag began.
    const from = center(readme)
    pointer(readme, 'pointerdown', from.x, from.y)
    const styles = tabNamed(canvasElement, 'navigation.css').getBoundingClientRect()
    pointer(readme, 'pointermove', styles.right - 4, from.y)
    await waitFor(() => expect(labels(canvasElement)).toEqual(['App.tsx', 'DocumentTabs.tsx', 'navigation.css', 'README.md']))
    await press('{Escape}')
    await waitFor(() => expect(labels(canvasElement)).toEqual(['App.tsx', 'DocumentTabs.tsx', 'README.md', 'navigation.css']))
    await expect(args.onReorder).toHaveBeenLastCalledWith(3, 2)
    await waitFor(() => expect(announced(canvasElement)).toBe('README.md is back where it started'))
    await expect(holder(readme)).not.toHaveAttribute('data-dragging')
    pointer(readme, 'pointerup', styles.right - 4, from.y)
    await expect(args.onReorder).toHaveBeenCalledTimes(4)
    await expect(args.onValueChange).not.toHaveBeenCalled()
  },
}

// A real drag with the browser's pointer: the tab moves, and the release
// doesn't select it (reordering never opens a document). A press that doesn't
// move is a click and selects.
export const DragDoesNotSelect: Story = {
  name: 'A drag doesn\'t select',
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement, args }) => {
    const tabs = tabNamed(canvasElement, 'DocumentTabs.tsx')
    await realDrag(tabs, tabNamed(canvasElement, 'README.md'))
    await waitFor(() => expect(labels(canvasElement)[0]).toBe('DocumentTabs.tsx'))
    await expect(args.onReorder).toHaveBeenCalled()
    await waitFor(() => expect(holder(tabs)).not.toHaveAttribute('data-dragging'))
    await expect(tabs).toHaveAttribute('aria-selected', 'false')
    await expect(args.onValueChange).not.toHaveBeenCalled()
    await realClick(tabs)
    await waitFor(() => expect(tabs).toHaveAttribute('aria-selected', 'true'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('tabs')
  },
}

// In a narrow strip the tabs scroll, and the open-tabs menu button shows. The
// menu lists every tab with its detail, the selected one checked; choosing one
// selects it, scrolls it into view and focuses it.
export const Overflow: Story = {
  args: { items: many },
  render: args => <Workspace {...args} width={360} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    const list = canvas.getByRole('tablist')
    const button = await waitFor(() => canvas.getByRole('button', { name: 'Open tabs' }))
    await expect(button).toHaveAttribute('aria-haspopup', 'menu')
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)

    await realClick(button)
    const menu = await waitFor(() => body.getByRole('menu', { name: 'Open tabs' }))
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    await expect(button).toHaveAttribute('aria-controls', menu.id)
    const entries = within(menu).getAllByRole('menuitemradio')
    await expect(entries).toHaveLength(8)
    await expect(entries[0]).toHaveAttribute('aria-checked', 'true')
    await expect(entries[0]).toHaveTextContent('book/chapter-1.md')
    await waitFor(() => expect(entries[0]).toHaveFocus())
    await realClick(entries[7])
    const last = tabNamed(canvasElement, 'Chapter 8.md')
    await waitFor(() => expect(last).toHaveAttribute('aria-selected', 'true'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('chapter-8')
    await waitFor(() => expect(last).toHaveFocus())
    await expect(body.queryByRole('menu')).toBeNull()
    const outer = list.getBoundingClientRect(), inner = holder(last).getBoundingClientRect()
    await expect(inner.left).toBeGreaterThanOrEqual(outer.left - 1)
    await expect(inner.right).toBeLessThanOrEqual(outer.right + 1)

    // By keyboard: Enter opens on the checked entry, the arrows move, Enter chooses.
    button.focus()
    await press('{Enter}')
    const again = await waitFor(() => body.getByRole('menu', { name: 'Open tabs' }))
    await waitFor(() => expect(within(again).getByRole('menuitemradio', { name: /^Chapter 8\.md/ })).toHaveFocus())
    await press('{ArrowUp}')
    await waitFor(() => expect(within(again).getByRole('menuitemradio', { name: /^Chapter 7\.md/ })).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(tabNamed(canvasElement, 'Chapter 7.md')).toHaveFocus())
    await expect(tabNamed(canvasElement, 'Chapter 7.md')).toHaveAttribute('aria-selected', 'true')

    // ArrowDown opens it too; Escape closes it with focus back on the button.
    button.focus()
    await press('{ArrowDown}')
    await waitFor(() => expect(body.getByRole('menu', { name: 'Open tabs' })).toBeInTheDocument())
    await press('{Escape}')
    await waitFor(() => expect(body.queryByRole('menu')).toBeNull())
    await expect(button).toHaveFocus()
    await expect(button).toHaveAttribute('aria-expanded', 'false')
  },
}

// overflow="always" shows the menu button whenever there are two or more tabs;
// "never" never does; "auto" only while the tabs don't fit.
export const OverflowModes: Story = {
  name: 'Overflow modes',
  render: args => <div style={{ display: 'grid', gap: 16 }}>
    <DocumentTabs {...args} label="Always" overflow="always" />
    <DocumentTabs {...args} label="Always, one tab" overflow="always" items={files.slice(0, 1)} />
    <div style={{ width: 280 }}><DocumentTabs {...args} label="Never" overflow="never" items={many} /></div>
    <DocumentTabs {...args} label="Auto" />
  </div>,
  play: async ({ canvasElement }) => {
    const strip = (name: string) => canvasElement.querySelector(`[aria-label="${name}"]`)?.closest('.sl-document-tabs') as HTMLElement
    await waitFor(() => expect(within(strip('Always')).getByRole('button', { name: 'Open tabs' })).toBeInTheDocument())
    await expect(within(strip('Always, one tab')).queryByRole('button', { name: 'Open tabs' })).toBeNull()
    const never = within(strip('Never')).getByRole('tablist')
    await expect(never.scrollWidth).toBeGreaterThan(never.clientWidth)
    await expect(within(strip('Never')).queryByRole('button', { name: 'Open tabs' })).toBeNull()
    await expect(within(strip('Auto')).queryByRole('button', { name: 'Open tabs' })).toBeNull()
  },
}

// The new-tab button asks the app for a tab; this app adds one and selects it.
export const AddsATab: Story = {
  name: 'Add',
  render: args => <Workspace {...args} width={420} />,
  play: async ({ canvasElement, args }) => {
    const add = within(canvasElement).getByRole('button', { name: 'New tab' })
    await expect(add).toHaveClass('sl-document-tabs-add')
    await realClick(add)
    await expect(args.onAdd).toHaveBeenCalledTimes(1)
    const untitled = await waitFor(() => tabNamed(canvasElement, 'Untitled 1'))
    await waitFor(() => expect(untitled).toHaveAttribute('aria-selected', 'true'))
    // The new selection is scrolled into view inside the list.
    const list = within(canvasElement).getByRole('tablist').getBoundingClientRect()
    await waitFor(() => expect(holder(untitled).getBoundingClientRect().right).toBeLessThanOrEqual(list.right + 1))
    await expect(add).toHaveFocus()
  },
}

export const CustomAddLabel: Story = {
  name: 'Add label',
  args: { addLabel: 'New file' },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'New file' }))
    await expect(args.onAdd).toHaveBeenCalledTimes(1)
  },
}

// A dirty tab reads its label, then "Unsaved changes", and shows a dot.
export const Dirty: Story = {
  name: 'Unsaved changes',
  play: async ({ canvasElement }) => {
    const app = within(canvasElement).getByRole('tab', { name: /^App\.tsx ?, Unsaved changes$/ })
    await expect(holder(app)).toHaveAttribute('data-dirty')
    await expect(holder(app).querySelector('.sl-document-tab-dirty')).not.toBeNull()
    const readme = within(canvasElement).getByRole('tab', { name: 'README.md' })
    await expect(holder(readme)).not.toHaveAttribute('data-dirty')
  },
}

// Uncontrolled: defaultValue picks the first selection, and DocumentTabs keeps
// it, closing the selected tab moves it to the neighbour too. Without
// defaultValue the first enabled tab is selected.
export const Uncontrolled: Story = {
  render: args => <div style={{ display: 'grid', gap: 16 }}>
    <Workspace {...args} uncontrolled defaultValue="tabs" />
    <DocumentTabs items={files} label="Defaults" />
  </div>,
  play: async ({ canvasElement, args }) => {
    const strip = canvasElement.querySelector('.sl-document-tabs') as HTMLElement
    const tabs = tabNamed(strip, 'DocumentTabs.tsx')
    await expect(tabs).toHaveAttribute('aria-selected', 'true')
    await realClick(tabNamed(strip, 'README.md'))
    await waitFor(() => expect(tabNamed(strip, 'README.md')).toHaveAttribute('aria-selected', 'true'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('readme')
    await press('{Delete}')
    await waitFor(() => expect(labels(strip)).toEqual(['App.tsx', 'DocumentTabs.tsx', 'navigation.css']))
    await expect(tabNamed(strip, 'App.tsx')).toHaveAttribute('aria-selected', 'true')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('app')
    await expect(within(strip).getByRole('tabpanel', { name: /^App\.tsx/ })).toBeInTheDocument()

    const defaults = within(canvasElement).getByRole('tablist', { name: 'Defaults' })
    await expect(within(defaults).getByRole('tab', { name: 'README.md' })).toHaveAttribute('aria-selected', 'true')
  },
}

// Controlled: the selection is the app's. A parent that ignores the change
// keeps its tab selected, and value={null} selects nothing, leaving the first
// enabled tab as the tab stop and the panel unlabelled.
export const Controlled: Story = {
  render: args => <div style={{ display: 'grid', gap: 16 }}>
    <DocumentTabs {...args} value="readme" label="Pinned" />
    <DocumentTabs {...args} value={null} label="Nothing open" items={[{ id: 'locked', label: 'Locked.md', disabled: true }, ...files.slice(2)]}>
      <Text>Nothing selected.</Text>
    </DocumentTabs>
  </div>,
  play: async ({ canvasElement, args }) => {
    const pinned = within(canvasElement).getByRole('tablist', { name: 'Pinned' })
    await realClick(within(pinned).getByRole('tab', { name: 'README.md' }))
    await realClick(within(pinned).getByRole('tab', { name: /^App\.tsx/ }))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('app')
    await expect(within(pinned).getByRole('tab', { name: 'README.md' })).toHaveAttribute('aria-selected', 'true')
    await expect(within(pinned).getByRole('tab', { name: /^App\.tsx/ })).toHaveAttribute('aria-selected', 'false')

    const none = within(canvasElement).getByRole('tablist', { name: 'Nothing open' })
    const tabs = within(none).getAllByRole('tab')
    await expect(tabs.filter(tab => tab.getAttribute('aria-selected') === 'true')).toHaveLength(0)
    await expect(tabs.filter(tab => tab.tabIndex === 0)).toEqual([within(none).getByRole('tab', { name: 'DocumentTabs.tsx' })])
    const locked = within(none).getByRole('tab', { name: 'Locked.md' })
    await expect(locked).toBeDisabled()
    await expect(closeOf(locked)).toBeNull()
    const panel = canvasElement.querySelectorAll('.sl-document-tabs-panel')
    await expect(panel).toHaveLength(1)
    await expect(panel[0]).not.toHaveAttribute('role')
    await expect(panel[0]).not.toHaveAttribute('aria-labelledby')
    // The arrows skip the disabled tab.
    within(none).getByRole('tab', { name: 'navigation.css' }).focus()
    await press('{ArrowRight}')
    await waitFor(() => expect(within(none).getByRole('tab', { name: 'DocumentTabs.tsx' })).toHaveFocus())
  },
}

// With children, one panel follows the bar, labelled by the selected tab, which
// alone points at it. Without children there is no panel and no aria-controls.
export const PanelLabelling: Story = {
  name: 'Panel labelling',
  render: args => <div style={{ display: 'grid', gap: 16 }}>
    <Workspace {...args} />
    <Workspace {...args} label="No panel" bare />
  </div>,
  play: async ({ canvasElement }) => {
    const [first, second] = Array.from(canvasElement.querySelectorAll<HTMLElement>('.sl-document-tabs'))
    const panels = within(first).getAllByRole('tabpanel')
    await expect(panels).toHaveLength(1)
    const panel = panels[0]
    await expect(panel).toHaveAttribute('tabindex', '0')
    const readme = tabNamed(first, 'README.md')
    await expect(readme).toHaveAttribute('aria-controls', panel.id)
    await expect(panel).toHaveAttribute('aria-labelledby', readme.id)
    for (const tab of within(first).getAllByRole('tab').filter(item => item !== readme)) await expect(tab).not.toHaveAttribute('aria-controls')
    await realClick(tabNamed(first, 'navigation.css'))
    await waitFor(() => expect(panel).toHaveAttribute('aria-labelledby', tabNamed(first, 'navigation.css').id))
    await expect(tabNamed(first, 'navigation.css')).toHaveAttribute('aria-controls', panel.id)
    await expect(readme).not.toHaveAttribute('aria-controls')
    await expect(panel).toHaveTextContent('Editing navigation.css.')

    await expect(within(second).queryByRole('tabpanel')).toBeNull()
    await expect(second.querySelector('.sl-document-tabs-panel')).toBeNull()
    for (const tab of within(second).getAllByRole('tab')) await expect(tab).not.toHaveAttribute('aria-controls')
  },
}

// A description is the tab's tooltip; a label cut short shows its full text there instead.
export const Tooltips: Story = {
  args: { items: [...files, { id: 'long', label: 'a-very-long-file-name-that-will-not-fit-in-the-tab.md' }] },
  render: args => <Workspace {...args} />,
  play: async ({ canvasElement }) => {
    const readme = tabNamed(canvasElement, 'README.md')
    await expect(readme).toHaveAccessibleDescription('docs/README.md')
    const long = tabNamed(canvasElement, 'a-very-long-file-name-that-will-not-fit-in-the-tab.md')
    const text = long.querySelector('.sl-document-tab-label') as HTMLElement
    await expect(text.scrollWidth).toBeGreaterThan(text.clientWidth)
    await waitFor(() => expect(long).toHaveAccessibleDescription('a-very-long-file-name-that-will-not-fit-in-the-tab.md'))
    await expect(tabNamed(canvasElement, 'navigation.css')).toHaveAccessibleDescription('')
    await realHover(readme)
    const tooltip = await waitFor(() => within(canvasElement.ownerDocument.body).getByRole('tooltip'))
    await expect(tooltip).toHaveTextContent('docs/README.md')
  },
}

const ref = createRef<HTMLDivElement>()

// The ref, className, style and other attributes reach the root; size sets data-size.
export const ForwardsRef: Story = {
  name: 'Ref and attributes',
  render: args => <DocumentTabs {...args} ref={ref} className="editor-tabs" style={{ maxWidth: 640 }} data-testid="strip" size="sm" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('strip')
    await expect(ref.current).toBe(root)
    await expect(root).toHaveClass('sl-document-tabs', 'editor-tabs')
    await expect(root).toHaveAttribute('data-size', 'sm')
    await expect(root.style.maxWidth).toBe('640px')
  },
}

// Under right-to-left text the tabs run from the right: Left moves to the next
// tab, Alt+Left moves the tab one place on, and the close control sits at the
// inline end, on the left.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Workspace {...args} /></Slant>,
  play: async ({ canvasElement, args }) => {
    const readme = tabNamed(canvasElement, 'README.md')
    const app = tabNamed(canvasElement, 'App.tsx')
    await expect(holder(app).getBoundingClientRect().right).toBeLessThanOrEqual(holder(readme).getBoundingClientRect().left + 1)
    const close = closeOf(readme) as HTMLElement
    const text = readme.querySelector('.sl-document-tab-label') as HTMLElement
    await expect(close.getBoundingClientRect().right).toBeLessThanOrEqual(text.getBoundingClientRect().left + 1)
    readme.focus()
    await press('{ArrowLeft}')
    await waitFor(() => expect(app).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(readme).toHaveFocus())
    await press('{Alt>}{ArrowLeft}{/Alt}')
    await waitFor(() => expect(labels(canvasElement)).toEqual(['App.tsx', 'README.md', 'DocumentTabs.tsx', 'navigation.css']))
    await expect(args.onReorder).toHaveBeenLastCalledWith(0, 1)
    await waitFor(() => expect(readme).toHaveFocus())
    await press('{Alt>}{ArrowRight}{/Alt}')
    await waitFor(() => expect(labels(canvasElement)[0]).toBe('README.md'))
    await expect(args.onReorder).toHaveBeenLastCalledWith(1, 0)
  },
}

export const DocsDemo = docsDemo('document-tabs')
