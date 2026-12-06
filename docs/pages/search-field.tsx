import { useState } from 'react'
import { Field, List, ListItem, SearchField, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const tasks = ['Slant forms pass', 'Number input steppers', 'Search shortcut', 'Theme selector swatches', 'File drop announcements']

function Demo() {
  const [query, setQuery] = useState('')
  const [searched, setSearched] = useState<string | null>(null)
  const found = tasks.filter(task => task.toLowerCase().includes(query.trim().toLowerCase()))
  return <Stack gap={16}>
    <Stack gap={10}>
      <SearchField value={query} onValueChange={setQuery} onSearch={setSearched} shortcut="/" label="Search tasks" placeholder="Search tasks" />
      <List>
        {found.map(task => <ListItem key={task} size="sm"><Text>{task}</Text></ListItem>)}
      </List>
      <Text variant="hint" role="status">
        {found.length ? `${found.length} of ${tasks.length} tasks` : `No tasks match “${query}”`}{searched !== null && ` · Enter searched for “${searched}”`}
      </Text>
    </Stack>
    <Field>
      <Field.Label>Filter checkpoints</Field.Label>
      <SearchField size="sm" defaultValue="handoff" placeholder="Checkpoint name" />
      <Field.Description>Uncontrolled, in a Field: the label names it, and Escape or the × clears it.</Field.Description>
    </Field>
  </Stack>
}

// Search field: a search input with a clear button and a page-wide shortcut.
const page: DocPage = {
  Demo,
  piece: pieceById('filter-bar'),
  usage: `import { Field, SearchField } from '@tutn/slant'

// Controlled: filter as the reader types; Enter calls onSearch.
const [query, setQuery] = useState('')
<SearchField value={query} onValueChange={setQuery} onSearch={runSearch}
  shortcut="/" label="Search tasks" placeholder="Search tasks" />

// Uncontrolled, submitted with a form: the input itself carries the name.
<form role="search" action="/search">
  <SearchField name="q" defaultValue="handoff" />
</form>

// In a Field: the label names it instead of \`label\`.
<Field>
  <Field.Label>Filter checkpoints</Field.Label>
  <SearchField onValueChange={setFilter} />
</Field>`,
  components: ['SearchField'],
  props: [
    { name: '…rest', type: 'InputHTMLAttributes<HTMLInputElement>', description: 'The ref and every other attribute (name, placeholder, autoFocus, aria-*, handlers) reach the <input type="search">; className and style go on the group.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <ul>
      <li>Escape clears the query when there is one, and goes no further, so a dialog around the field stays open. With the field empty it does nothing of its own.</li>
      <li>Enter calls <code>onSearch</code> with the query, and still submits a form around the field.</li>
      <li>The <code>shortcut</code> key (a single character, such as <code>/</code>) focuses the field from anywhere on the page, unless the reader is typing in another field or holds Ctrl, Alt or Meta. It is shown as a key hint while the field is empty, and set as <code>aria-keyshortcuts</code>.</li>
    </ul>
    <h3>Accessibility</h3>
    <p>The input has the searchbox role. Its name is <code>label</code>, or the root's <code>messages.search</code> ("Search"), unless a <a href="/lab/slant/docs/field">Field</a>'s label or <code>aria-labelledby</code> names it. The clear button appears only while there is a query, is named by <code>messages.clearSearch</code>, and stays out of the tab order since Escape does the same; after a click it puts focus back in the field.</p>
    <p>It is drawn as an <a href="/lab/slant/docs/input-group">Input group</a>. For a list of commands rather than a query, see <a href="/lab/slant/docs/command-bar">Command bar</a>.</p>
  </>,
}

export default page
