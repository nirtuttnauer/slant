import { useId, useState } from 'react'
import { Row, SplitButton, Stack, Switch, Text, type SplitButtonItem } from '@tutn/slant'
import type { DocPage } from '../types'

const targets: SplitButtonItem[] = [
  { id: 'finder', label: 'Reveal in Finder' },
  { id: 'terminal', label: 'Open in Terminal' },
  { separator: true },
  { id: 'copy', label: 'Copy path' },
]
const opened: Record<string, string> = { editor: 'Opened in the editor', finder: 'Revealed in Finder', terminal: 'Opened in Terminal', copy: 'Copied the path' }
const methods = [
  { id: 'merge', label: 'Create a merge commit', action: 'Merge', done: 'Merged' },
  { id: 'squash', label: 'Squash and merge', action: 'Squash and merge', done: 'Squashed and merged' },
  { id: 'rebase', label: 'Rebase and merge', action: 'Rebase and merge', done: 'Rebased and merged' },
]

// An opener with its other targets, and a merge button whose menu picks the
// method the action then runs, its action held back until the checks pass.
function Demo() {
  const id = useId()
  const [method, setMethod] = useState('squash')
  const [ready, setReady] = useState(true)
  const [last, setLast] = useState('')
  const chosen = methods.find(entry => entry.id === method) ?? methods[0]
  const items: SplitButtonItem[] = methods.map(entry => ({ id: entry.id, label: entry.label, kind: 'radio', checked: entry.id === method, group: 'Merge method' }))
  return <Stack gap={14}>
    <Row>
      <SplitButton items={targets} onClick={() => setLast(opened.editor)} onSelect={target => setLast(opened[target])}>Open in Editor</SplitButton>
      <SplitButton variant="primary" menuLabel="Merge method" items={items} onSelect={setMethod} actionDisabled={!ready}
        onClick={() => setLast(`${chosen.done} the branch`)}>{chosen.action}</SplitButton>
    </Row>
    <Row gap={8}>
      <Switch id={id} size="sm" checked={ready} onCheckedChange={setReady} />
      <Text as="label" htmlFor={id}>Checks passed</Text>
    </Row>
    <Text muted aria-live="polite">{last || 'Press an action, or open a menu with its chevron (Alt+ArrowDown from the action).'}</Text>
  </Stack>
}

// Split button: a main action and a menu of the others, in one control.
const page: DocPage = {
  Demo,
  usage: `import { SplitButton, type SplitButtonItem } from '@tutn/slant'

// The action is the children and onClick; the menu is Menu's items and onSelect.
const targets: SplitButtonItem[] = [
  { id: 'finder', label: 'Reveal in Finder' },
  { id: 'terminal', label: 'Open in Terminal' },
]
<SplitButton onClick={openInEditor} items={targets} onSelect={id => open(id)}>Open in Editor</SplitButton>

// Both halves share variant, tone and size. actionDisabled holds back only the
// action, which keeps its focus; the menu still works.
<SplitButton variant="primary" menuLabel="More merge options" items={mergeOptions} onSelect={setMethod}
  actionDisabled={!ready} onClick={merge}>Merge</SplitButton>

// Parts instead of items, for rich content: Menu's own parts.
<SplitButton onClick={deploy} onSelect={run} menu={<>
  <SplitButton.Item id="preview">Deploy a preview</SplitButton.Item>
  <SplitButton.Sub label="Roll back to">
    <SplitButton.Item id="v41">v41</SplitButton.Item>
    <SplitButton.Item id="v40">v40</SplitButton.Item>
  </SplitButton.Sub>
</>}>Deploy</SplitButton>

// The menu keeps its own open state; pass open and onOpenChange to control it.
<SplitButton open={open} onOpenChange={setOpen} items={targets} onSelect={run}>Open</SplitButton>`,
  components: ['SplitButton'],
  props: [
    { name: 'SplitButton.Item, .CheckboxItem, .RadioItem, .Group, .Sub, .Separator', type: 'Menu’s parts', description: 'The parts for `menu`: Menu.Item and the rest themselves, under the split button’s name. Read the Menu page for their props.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the attached ButtonGroup around both halves (a role="group" div with .sl-split-button). The halves are .sl-split-button-action and .sl-split-button-menu.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves to the action, then to the menu button: two tab stops' },
    { keys: 'Enter / Space', does: 'on the action, runs it; on the menu button, opens the menu on its checked radio item, or the first' },
    { keys: 'Alt+↓', does: 'on the action, opens the menu on its first item (↓ alone stays with the browser)' },
    { keys: '↓ / ↑', does: 'on the menu button, open the menu on its checked radio item (or the first), or on its last' },
    { keys: '↓ / ↑, Home / End, letters', does: 'in the menu, move as in Menu: wrapping past disabled items, jumping, and typeahead' },
    { keys: 'Enter / Space', does: 'in the menu, choose the item: onSelect gets its id, and the menu closes (a checkbox item leaves it open) with focus on the menu button' },
    { keys: 'Esc', does: 'closes the menu and returns focus to the menu button' },
    { keys: 'Tab / Shift+Tab', does: 'in the menu, close it and move on from the menu button, as if the list were not there: Shift+Tab lands on the action' },
  ],
  a11y: [
    'Two native buttons in a `role="group"`. The action is named by its content; the menu button by `menuLabel` ("More actions" by default, from `messages.moreActions`), with `aria-haspopup="menu"`, `aria-expanded` and, while open, `aria-controls`.',
    'The menu is a `role="menu"` named by the menu button through `aria-labelledby`, with Menu’s roles, keys and focus return.',
    'Two split buttons on one page both called "More actions" are hard to tell apart: give each a `menuLabel` that says whose actions they are, such as "More merge options".',
    '`actionDisabled` sets `aria-disabled` on the action rather than `disabled`, so it keeps its tab stop and a screen reader can still find it and hear that it is unavailable; say why nearby. `disabled` disables both halves natively.',
  ],
  notes: <>
    <h3>When to use it</h3>
    <p>For one action people take most of the time, with a few close alternatives: Open in Editor with Reveal in Finder beside it, Merge with its other methods. The action runs at once; the alternatives wait in the menu. When no action leads, use a <a href="/lab/slant/docs/menu">Menu</a>; when the actions are equal and few, a <a href="/lab/slant/docs/button-group">ButtonGroup</a>.</p>
    <h3>Look</h3>
    <p>The two halves are an attached ButtonGroup’s buttons, sharing its variant, tone and size, and inside another ButtonGroup they take its size and variant as a Button would. Secondary halves share their hairline border; ghost and primary ones get a seam between them instead, in the fill’s text colour on primary. The menu half is narrower than a square icon button.</p>
    <h3>The menu</h3>
    <p>It is Menu’s own list, from <code>items</code> (Menu’s <code>MenuItem</code>, so groups, sticky groups, separators, checkbox and radio items, disabled items and submenus all work) or from parts in <code>menu</code>, or both, parts last. It renders in a portal, hangs from the whole control, its end edge lined up with the menu button’s by default (<code>placement="bottom-end"</code>), and flips above when there is no room below. Choosing an item calls <code>onSelect</code>, not <code>onClick</code>.</p>
  </>,
  related: ['menu', 'button-group', 'button', 'context-menu'],
}

export default page
