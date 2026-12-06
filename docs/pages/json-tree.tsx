import { useState } from 'react'
import { JsonTree, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const response = {
  id: 'run_8f2c91',
  model: 'opus',
  status: 'succeeded',
  cached: false,
  error: null,
  usage: { input_tokens: 1843, output_tokens: 412, 'cache read': 0 },
  steps: [
    { name: 'plan', ms: 812, ok: true },
    { name: 'build', ms: 8120, ok: true },
    { name: 'test', ms: 20431, ok: true, retries: 1 },
  ],
  tags: ['nightly', 'main'],
  notes: 'Ran on the nightly runner after the cache was warmed; the test step retried once after a network fetch timed out.',
}

// A run's response, open two levels, with the last copy written under it.
function Demo() {
  const [copied, setCopied] = useState<string | null>(null)
  return <Stack gap={14}>
    <JsonTree label="Run response" data={response} defaultExpandDepth={2} style={{ maxWidth: 520 }}
      onCopy={(kind, text) => setCopied(`${kind}: ${text.length > 60 ? `${text.slice(0, 60)}…` : text}`)} />
    <Text variant="hint">{copied ? `Copied ${copied}` : 'Each row’s ⋯ button, Shift+F10 or a right-click opens Copy value, Copy path and Copy JSON.'}</Text>
  </Stack>
}

// JsonTree: JSON as Slant's Tree, typed values, paths, a copy menu per row and paging.
const page: DocPage = {
  Demo,
  usage: `import { JsonTree } from '@tutn/slant'

// Uncontrolled: open to a depth (1, the default, shows the root's children).
<JsonTree label="Response body" data={payload} defaultExpandDepth={2} />

// Or start from chosen paths.
<JsonTree label="Response body" data={payload} defaultExpanded={['$', '$.user', '$.items[0]']} />

// Controlled: you hold the open paths. onCopy hears every copy from the row menu.
const [open, setOpen] = useState(['$'])
<JsonTree label="Config" data={config} expanded={open} onExpandedChange={setOpen}
  onCopy={(kind, text) => track(kind)} />

// Long arrays and objects show 100 children at a time; pageSize changes it.
// copyable={false} drops the row menu.
<JsonTree label="Samples" data={samples} pageSize={50} copyable={false} size="md" />`,
  components: ['JsonTree'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLUListElement>', description: 'className, style, the ref and other attributes reach the role="tree" list (Tree\'s), which is dir="ltr" unless you pass a dir.' },
  ],
  keyboard: [
    { keys: '↓ / ↑', does: 'moves to the next or previous visible row' },
    { keys: 'Home / End', does: 'moves to the first or last visible row' },
    { keys: '→', does: 'opens a closed object or array; on an open one, moves to its first child' },
    { keys: '←', does: 'closes an open object or array; otherwise moves to its parent' },
    { keys: 'Enter / Space', does: 'opens or closes an object or array; on a “show more” row, shows the next page and moves to its first row' },
    { keys: '*', does: 'opens every object and array beside the focused row' },
    { keys: 'a–z, 0–9', does: 'moves to the next visible row whose key or index starts with the letters typed' },
    { keys: 'Shift+F10 / Menu key', does: 'opens the focused row’s menu: Copy value, Copy path, Copy JSON' },
    { keys: '↓ / ↑ / Home / End, Enter', does: 'in the menu, moves between the copies and makes one; focus returns to the row' },
    { keys: 'Escape', does: 'closes the menu without copying; focus returns to the row' },
  ],
  a11y: [
    'It is Slant’s Tree: a `role="tree"` named by `label` (or `aria-labelledby`), one `treeitem` per row with `aria-level` and `aria-expanded` on objects and arrays, and one tab stop that moves with focus. The tree keeps no selection, so no row is ever `aria-selected`.',
    'Each row is named as it reads, without the brackets: `status: "succeeded"`, `user: 3 keys`, `tags: 3 items`; the root by its size. Strings keep their JSON quotes, so `"3"` and `3` stay apart.',
    'The ⋯ button is `tabIndex` −1, named “Row actions” (`messages.jsonRowActions`) with `aria-haspopup="menu"`, so the tree keeps one tab stop; the keyboard opens the same menu with Shift+F10 or the menu key. A press on the button doesn’t move focus, and the menu returns it to the row.',
    'A copy is announced through the root’s polite announcer (“Copied”, or that copying failed).',
    'Colour carries the value’s type alone, through the code-token colours, which hold 4.5:1 on the tree’s `--sl-bg` in every theme; the text says the same thing (quotes, `true`, `null`).',
  ],
  notes: <>
    <h3>Paths</h3>
    <p>Every row’s id is its path from the root, JSONPath-like: <code>$</code> for the root, <code>.name</code> for a key that is an identifier, <code>["first name"]</code> for any other key, <code>[2]</code> for an index, so <code>$.user.tags[2]</code>. <code>expanded</code>, <code>defaultExpanded</code> and <code>onExpandedChange</code> carry these paths, and Copy path writes one.</p>
    <h3>Values</h3>
    <p>Strings show with their quotes and escapes, so a string stays on one line; numbers, and <code>true</code>, <code>false</code> and <code>null</code> as keywords. A long key or value ends in an ellipsis. An object or array shows <code>{'{…}'}</code> or <code>[…]</code> and its size; an empty one can’t open. Anything JSON.stringify could write works: a <code>toJSON</code> method is used (a Date shows as its ISO string), a bigint shows with its <code>n</code>, <code>undefined</code> as a keyword. Copy value writes a string without its quotes and anything else as compact JSON; Copy JSON writes <code>JSON.stringify(value, null, 2)</code>.</p>
    <h3>Opening</h3>
    <p>Enter, Space and a click on a row open or close it; the chevron does too. Children are only built while their parent is open, and <code>defaultExpandDepth</code> opens the first page of each level only.</p>
    <h3>Paging</h3>
    <p>An object or array with more than <code>pageSize</code> children (100) shows the first page, then a last row reading “Show 100 more of 250”. Enter, Space or a click on it shows the next page and moves focus to the first row it added.</p>
    <h3>Direction</h3>
    <p>JSON reads left to right in every language, so the tree is <code>dir="ltr"</code> under <code>dir="rtl"</code> too: children indent to the right and Right opens. The counts and the “show more” row take their own direction from their words, and the menu follows the page.</p>
  </>,
  related: ['tree', 'code-block', 'context-menu', 'description-list', 'diff-view'],
}

export default page
