import { useState } from 'react'
import { Button, FilterBar, Stack, Text, type FilterCondition, type FilterView } from '@tutn/slant'
import type { DocPage } from '../types'

const state: FilterCondition = { id: 'state', label: 'State', value: 'In progress' }
const owner: FilterCondition = { id: 'owner', label: 'Owner', value: 'Me' }
const priority: FilterCondition = { id: 'priority', label: 'Priority', value: 'High' }

// Two saved views, each with its own conditions.
const views: FilterView[] = [
  { id: 'mine', label: 'My open issues' },
  { id: 'urgent', label: 'Urgent' },
]
const savedConditions: Record<string, FilterCondition[]> = { mine: [state, owner], urgent: [priority] }
const same = (a: FilterCondition[], b: FilterCondition[]) =>
  a.length === b.length && a.every((condition, index) => condition.id === b[index].id && condition.value === b[index].value)

function Demo() {
  const [saved, setSaved] = useState(savedConditions)
  const [view, setView] = useState('mine')
  const [conditions, setConditions] = useState(savedConditions.mine)
  const hasPriority = conditions.some(condition => condition.id === priority.id)
  const count = conditions.length
  return <Stack gap={16}>
    <FilterBar label="Issue filters" conditions={conditions}
      views={views} view={view} modified={!same(conditions, saved[view])}
      onViewChange={id => { setView(id); setConditions(saved[id]) }}
      onResetView={() => setConditions(saved[view])}
      onUpdateView={() => setSaved(current => ({ ...current, [view]: conditions }))}
      onRemove={id => setConditions(current => current.filter(condition => condition.id !== id))}
      onClear={() => setConditions([])}>
      <Button size="sm" variant="ghost" disabled={hasPriority}
        onClick={() => setConditions(current => [...current, priority])}>Add priority filter</Button>
    </FilterBar>
    <Text variant="hint">{count === 0 ? 'No filters applied.' : `${count} ${count === 1 ? 'condition' : 'conditions'} applied.`} Change one to see the view marked modified. This example keeps the views and the summary; your app applies the conditions to its data.</Text>
  </Stack>
}

const page: DocPage = {
  Demo,
  usage: `import { useState } from 'react'
import { Button, FilterBar, type FilterCondition, type FilterView } from '@tutn/slant'

const [conditions, setConditions] = useState<FilterCondition[]>([
  { id: 'state', label: 'State', value: 'In progress' },
  { id: 'owner', label: 'Owner', value: 'Me' },
])
const remove = (id: string) => setConditions(current =>
  current.filter(condition => condition.id !== id))

<FilterBar label="Issue filters" conditions={conditions} onRemove={remove}
  onClear={() => setConditions([])}>
  <Button size="sm" onClick={openFilterPicker}>Add filter</Button>
</FilterBar>

// Saved views, controlled: your app swaps the conditions when a view is
// chosen, and says when they no longer match the view's saved ones.
const views: FilterView[] = [
  { id: 'mine', label: 'My open issues' },
  { id: 'urgent', label: 'Urgent' },
]
const [view, setView] = useState('mine')

<FilterBar label="Issue filters" conditions={conditions} onRemove={remove}
  views={views} view={view}
  onViewChange={id => { setView(id); setConditions(saved[id]) }}
  modified={!sameConditions(conditions, saved[view])}
  onResetView={() => setConditions(saved[view])}
  onUpdateView={() => saveView(view, conditions)} />

// Uncontrolled: the picker keeps the current view and reports each choice.
<FilterBar label="Issue filters" conditions={conditions} onRemove={remove}
  views={views} defaultView="mine" onViewChange={id => setConditions(saved[id])} />`,
  components: ['FilterBar'],
  props: [
    { name: 'children', type: 'ReactNode', description: 'An optional caller-owned add-filter control, menu trigger or other action.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref reach the outer group.' },
  ],
  notes: <>
    <h3>Controlled conditions</h3>
    <p>Give every condition a stable, unique <code>id</code>, a field label and a human-readable value. The bar displays the current conditions and requests removal; your app updates the array and applies the filtering. Use values such as “Open or in progress” to express combinations without exposing query syntax.</p>
    <p>Pass <code>onClear</code> to offer a clear-all action while the array is nonempty. The button reads <code>messages.clearFilters</code>, or your <code>clearLabel</code>. With no conditions, the bar keeps its children so an add-filter control remains available. Pair it with <a href="/lab/slant/docs/menu">Menu</a> or <a href="/lab/slant/docs/popover">Popover</a> to supply your own condition picker.</p>
    <h3>Saved views</h3>
    <p>Pass <code>views</code>, each a <code>FilterView</code> with an <code>id</code> and a <code>label</code>, and the bar leads with a view picker: a small <a href="/lab/slant/docs/select">Select</a> named <code>messages.savedView</code>, showing the current view. Control it with <code>view</code> and <code>onViewChange</code> (null shows the placeholder), or give it a <code>defaultView</code> and let it keep its own. Choosing a view only reports it: your app swaps in that view's conditions.</p>
    <p>Your app also decides when the live conditions have drifted from the view's saved ones and passes <code>modified</code>. While it's true, a "Modified" badge (<code>messages.viewModified</code>) follows the picker, then a Reset button with <code>onResetView</code> (<code>messages.resetView</code>: put the saved conditions back) and an Update button with <code>onUpdateView</code> (<code>messages.updateView</code>: save the live ones into the view), both small. Renaming, deleting and saving a new view belong to your app, in a menu or a dialog of its own. Without <code>views</code>, <code>modified</code> and the two callbacks show nothing.</p>
    <h3>Keyboard and layout</h3>
    <p>Each remove button includes the field and value in its accessible name, using the kit's <code>messages.remove</code>. Enter, Space, Backspace and Delete request removal. Once the caller updates the array, focus moves to the next condition, then the previous one if necessary. After the last removal it moves to a remaining action after the conditions, then the view picker, or the group itself. Delayed updates respect focus that the user has moved elsewhere.</p>
    <p>Reset and Update leave as soon as <code>modified</code> turns false. If one of them had focus, focus moves to the view picker rather than the page, whether the change came from the button or from elsewhere in your app; focus the user has already moved on stays where it is.</p>
    <p>Conditions and actions wrap at narrow widths. Long labels and unbroken values wrap inside their chip so its remove button stays reachable; a long view name is cut short inside the picker, which fits its view's name rather than the bar's width. A hairline sets the view controls off from the conditions. The group is not an extra Tab stop; it takes programmatic focus only when there is no remaining control.</p>
  </>,
  keyboard: [
    { keys: 'Tab', does: 'moves through the view picker, Reset and Update, each condition\'s remove button, your actions and Clear all. The group itself is not a stop.' },
    { keys: 'Enter / Space / Backspace / Delete', does: 'on a remove button, requests that condition\'s removal; focus moves on once your app removes it' },
    { keys: 'Enter / Space / ↓ / ↑', does: 'on the view picker, opens the list of views; Select\'s keys move through it and choose one' },
    { keys: 'Enter / Space', does: 'on Reset or Update, calls onResetView or onUpdateView; once modified turns false, focus moves to the picker' },
  ],
  a11y: [
    'label names the group; remove buttons identify both the field and its value.',
    'Native buttons support Enter and Space; Chip also supports Backspace and Delete.',
    'Controlled removal preserves keyboard focus without stealing it after a delayed update.',
    'The view picker is a combobox named `messages.savedView` ("Saved view"); its text is the current view, never its name.',
    'The "Modified" badge sits in a `role="status"` region that is rendered whenever `views` is, so its arrival is announced politely; while modified, it also describes the picker (`aria-describedby`).',
    'When Reset or Update disappears under focus, focus moves to the picker instead of falling back to the page.',
  ],
  related: ['chip', 'select', 'menu', 'popover', 'table'],
}

export default page
