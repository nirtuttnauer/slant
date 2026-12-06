import { DescriptionList, type DescriptionItem } from '@tutn/slant'
import type { DocPage } from '../types'

const run: DescriptionItem[] = [
  { term: 'Run', value: 'run_8f2c91', copyable: true, mono: true },
  { term: 'Model', value: 'opus' },
  { term: 'Branch', value: 'claude/slant-p10', copyable: true, mono: true, description: 'Cut from main at 67fce9f' },
  { term: 'Started', value: 'Today at 14:02' },
  { term: 'Owner' },
  { term: 'Limits', items: [{ term: 'CPU', value: '4 cores' }, { term: 'Memory', value: '16 GB' }] },
]

// An agent run's facts in two columns: two values to copy, a hint, a missing
// owner and a nested group.
function Demo() {
  return <DescriptionList columns={2} items={run} />
}

// DescriptionList: facts as terms and values.
const page: DocPage = {
  Demo,
  usage: `import { DescriptionList, RelativeTime } from '@tutn/slant'

// Uniform facts: an items array. A missing value reads "Not set"; a nested
// group's term heads its own list.
<DescriptionList columns={2} items={[
  { term: 'Run', value: 'run_8f2c91', copyable: true, mono: true },
  { term: 'Started', value: <RelativeTime date={start} /> },
  { term: 'Owner' },
  { term: 'Limits', items: [{ term: 'CPU', value: '4 cores' }, { term: 'Memory', value: '16 GB' }] },
]} />

// Copy something other than what shows, and name the button yourself.
<DescriptionList items={[
  { term: 'Token', value: 'sk-…3f9a', copyable: fullToken, copyLabel: 'Copy the full token', mono: true },
]} />

// Terms above their values, smaller, with your own word for a missing value.
<DescriptionList layout="stacked" size="sm" emptyText="None" items={facts} />

// Rich items: the compound form.
<DescriptionList>
  <DescriptionList.Item term="Model" value="opus" copyable />
  <DescriptionList.Item term="Status" value={<Badge tone="success">Running</Badge>} />
</DescriptionList>`,
  components: ['DescriptionList'],
  props: [
    { name: 'DescriptionList.Item term', type: 'ReactNode', required: true, description: 'The term: what the value is.' },
    { name: 'DescriptionList.Item value', type: 'ReactNode', description: 'The value. A missing one (undefined, null or \'\') shows the list\'s emptyText.' },
    { name: 'DescriptionList.Item copyable', type: 'boolean | string', description: 'Adds a copy button after the value. true copies a string or number value (anything else as the text it shows); a string is the text to copy instead.' },
    { name: 'DescriptionList.Item copyLabel', type: 'string', default: 'messages.copyTerm(term)', description: 'The copy button\'s accessible name; messages.copy when the term isn\'t a string.' },
    { name: 'DescriptionList.Item mono', type: 'boolean', description: 'Sets the value in the monospace font.' },
    { name: 'DescriptionList.Item description', type: 'ReactNode', description: 'A hint under the value.' },
    { name: 'DescriptionList.Item items', type: 'readonly DescriptionItem[]', description: 'Makes the item a nested group, headed by its term.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on the <dl>, and on each DescriptionList.Item\'s <div>.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through the copy buttons, and anything focusable in the values' },
    { keys: 'Enter / Space', does: 'on a copy button, copies its value' },
  ],
  a11y: [
    'A real `<dl>`: each item is a `<div>` holding a `<dt>` and a `<dd>`, which is valid inside a `dl`, so a screen reader announces a list of terms and their definitions. A group is the same, its `<dd>` holding a nested `<dl>`.',
    'A missing value reads `emptyText` (`messages.noValue`, “Not set”) in words, muted, and the item gets `data-empty`, so nothing is left blank.',
    'The copy button is icon-only, named `copyLabel` or `messages.copyTerm(term)` (“Copy Run”). After a copy it shows a check and is named “Copied” (`messages.copied`) for 1.6 seconds, keeping focus, and the root’s polite announcer says it too.',
    'Where the clipboard is missing or refuses, the value’s text is selected so it can be copied by hand, and the announcer says so (`messages.copySelected`).',
  ],
  notes: <>
    <h3>Layout</h3>
    <p><code>layout="inline"</code> puts each term beside its value, the term taking a third of the item; <code>"stacked"</code> puts it above. <code>columns={'{2}'}</code> lays the items out in two columns while each can be 15rem wide and drops to one below that, with no container query, so the list sizes to its content wherever it sits. A nested group always has one column and takes the list's layout, size and <code>emptyText</code>.</p>
    <h3>Copying</h3>
    <p><code>copyable</code> copies a string or number value as it is. For any other value it copies the text it shows, so pass a string to copy something else: the full token behind a masked one, an id behind its link. An item with no value has no copy button.</p>
  </>,
  related: ['card', 'table', 'copy-button', 'relative-time', 'field-diff'],
}

export default page
