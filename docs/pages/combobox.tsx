import { useEffect, useRef, useState } from 'react'
import { Combobox, Field, Stack, type ComboboxOption } from '@tutn/slant'
import type { DocPage } from '../types'

const people: ComboboxOption[] = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Design' },
  { value: 'alan', label: 'Alan Turing', description: 'Platform' },
  { value: 'grace', label: 'Grace Hopper', description: 'Compilers' },
  { value: 'hedy', label: 'Hedy Lamarr', description: 'Research', disabled: true, reason: 'On leave until March' },
  { value: 'katherine', label: 'Katherine Johnson', description: 'Releases' },
  { value: 'margaret', label: 'Margaret Hamilton', description: 'Reliability' },
]

const repositories = ['slant', 'slant-mcp', 'site', 'kit-swift', 'release-notes', 'design-tokens', 'docs', 'playground']
  .map(name => ({ value: name, label: `tutn/${name}` }))

// A stand-in for a server search: the matches answer 300 ms after each change
// of the text, and a newer search replaces one still on its way.
function useRepositorySearch() {
  const [results, setResults] = useState<ComboboxOption[]>(repositories)
  const [pending, setPending] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const search = (text: string) => {
    window.clearTimeout(timer.current)
    setPending(true)
    timer.current = window.setTimeout(() => {
      const needle = text.trim().toLowerCase()
      setResults(repositories.filter(repository => repository.label.includes(needle)))
      setPending(false)
    }, 300)
  }
  return { results, pending, search }
}

function Demo() {
  const [assignee, setAssignee] = useState<string | null>('grace')
  const repos = useRepositorySearch()
  const chosen = people.find(person => person.value === assignee)
  return <Stack gap={16}>
    <Field>
      <Field.Label>Assignee</Field.Label>
      <Combobox options={people} value={assignee} onValueChange={setAssignee} placeholder="Type a name" />
      <Field.Description>
        Controlled: {chosen ? `${chosen.label} is assigned` : 'nobody is assigned'}. Type to filter, or open the whole list with ↓ or the chevron.
      </Field.Description>
    </Field>
    <Field>
      <Field.Label>Repository</Field.Label>
      <Combobox options={repos.results} filter={false} loading={repos.pending} onInputValueChange={repos.search}
        placeholder="Search repositories" name="repository" />
      <Field.Description>Async: each change of the text starts a search that answers 300 ms later, and the list says it is loading meanwhile.</Field.Description>
    </Field>
  </Stack>
}

// Combobox: an input that filters a list of options as the reader types.
const page: DocPage = {
  Demo,
  usage: `import { Combobox, Field, type ComboboxOption } from '@tutn/slant'

const people = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'grace', label: 'Grace Hopper', description: 'Compilers' },
  { value: 'hedy', label: 'Hedy Lamarr', disabled: true, reason: 'On leave until March' }, // says why it can't be chosen
]

// Uncontrolled: it keeps its own value; the list filters as the reader types.
<Combobox label="Assignee" options={people} defaultValue="ada" />

// Controlled, in a Field: the label names the input and its list.
const [assignee, setAssignee] = useState<string | null>(null)
<Field invalid={assignee === null}>
  <Field.Label>Assignee</Field.Label>
  <Combobox options={people} value={assignee} onValueChange={setAssignee} />
  <Field.Error>Choose who answers for this task.</Field.Error>
</Field>

// Async: filter on the server, pass the results back, and say when they're on their way.
const [results, setResults] = useState<ComboboxOption[]>([])
const [pending, setPending] = useState(false)
const search = async (text: string) => {
  setPending(true)
  setResults(await searchRepositories(text))
  setPending(false)
}
<Combobox label="Repository" options={results} filter={false} loading={pending} onInputValueChange={search} />

// Free text as well as the options, submitted with a form.
<form>
  <Combobox label="Label" options={labels} allowCustom name="label" />
</form>`,
  components: ['Combobox'],
  props: [
    { name: '…rest', type: 'InputHTMLAttributes<HTMLInputElement>', description: 'The ref and every other attribute (id, placeholder, autoFocus, aria-*, handlers) reach the visible <input>; className and style go on the group. `name` and `form` go on the hidden input that carries the value.' },
  ],
  notes: <>
    <h3>Keyboard</h3>
    <ul>
      <li>Typing opens the list, filtered to the matching options, with the first enabled match active, so Enter takes it.</li>
      <li>ArrowDown opens the list on the chosen option (else the first) and ArrowUp on the last; with the list open they move through it, skipping disabled options and wrapping at the ends. Alt+ArrowDown opens it without moving, Alt+ArrowUp closes it.</li>
      <li>Enter chooses the active option and closes the list, without submitting a form around the field. With no option active it leaves the text as a blur would, and a form submits as usual.</li>
      <li>Escape closes the list; with the list closed it clears the text, which chooses nothing. Either way it goes no further, so a dialog around the field stays open. On an empty, closed field it does nothing of its own.</li>
      <li>Home, End and the other editing keys stay with the input's caret. Tab closes the list without choosing and moves on.</li>
    </ul>
    <h3>Choosing and leaving</h3>
    <p>The value is the chosen option's <code>value</code>, and choosing one writes its text (<code>textValue</code>, else a string <code>label</code>) into the input. What the reader types filters the list but chooses nothing until Enter or a click. Leaving the field (blur, Tab, a press outside) puts the chosen option's text back, or empties the input when nothing is chosen, and clearing the text sets the value to <code>null</code>. With <code>allowCustom</code>, the typed text stays: text that names an option (in any case) chooses it, and any other text leaves the value <code>null</code> and is what a form submits.</p>
    <p>Opening the list with the arrows or the chevron button shows every option; typing narrows it again. The text is state too: <code>inputValue</code>, <code>defaultInputValue</code> and <code>onInputValueChange</code> control it, and <code>onInputValueChange</code> also hears the rewrites that choosing and leaving make.</p>
    <h3>Async sources</h3>
    <p>Pass <code>filter=&#123;false&#125;</code> to show <code>options</code> as given, search from <code>onInputValueChange</code>, and set <code>loading</code> while the results are on their way: the list is marked <code>aria-busy</code> and shows <code>messages.loadingResults</code> under whatever options it has. The first result becomes active as it arrives. The chosen option's text is remembered, so it comes back on leaving the field even after the option has dropped out of the results. For a value whose option isn't loaded yet, pass its text as <code>defaultInputValue</code> or <code>inputValue</code>.</p>
    <h3>Accessibility</h3>
    <p>The input has <code>role="combobox"</code> with <code>aria-autocomplete="list"</code>, and focus never leaves it: <code>aria-activedescendant</code> names the active option, and a press on an option or on the chevron keeps focus in the input. The list is a listbox named like the input: by a <a href="/lab/slant/docs/field">Field</a>'s label, <code>aria-labelledby</code> or <code>label</code>. When nothing matches, the popup shows <code>emptyText</code> (by default <code>messages.noResults</code>) in place of the list, and the input reports itself collapsed, since there is no listbox to point at. The number of results is announced politely (<code>messages.results</code>) once the list has settled for 400 ms after the text or the options change. The chevron button is named by <code>messages.showOptions</code> and stays out of the tab order, since the arrow keys do the same.</p>
    <p>A disabled option with a <code>reason</code> shows it as a line under its label, after any description, readable while the rest of the option dims. It is the option’s accessible description (<code>aria-describedby</code>), kept out of its name so it is read once. The arrows skip the option, typing its name leaves nothing active (so Enter chooses nothing), and a click on it does nothing.</p>
    <h3>Forms</h3>
    <p>The visible input carries the text and no name. With <code>name</code>, a hidden input submits the chosen value, or with <code>allowCustom</code> the typed text when no option is chosen; it is empty while nothing is. Inside a Field the field's id, description, error, <code>invalid</code>, <code>disabled</code>, <code>required</code> and <code>readOnly</code> reach the input; read-only, it shows the value and never opens.</p>
    <h3>Behaviour</h3>
    <p>The list opens in a portal anchored to the whole field, at least as wide as it, and flips above when there is no room below; inside a <a href="/lab/slant/docs/dialog">Dialog</a> or a <a href="/lab/slant/docs/popover">Popover</a> it renders inside that layer. For a fixed list without typing, use <a href="/lab/slant/docs/select">Select</a>; for several values, <a href="/lab/slant/docs/tag-input">Tag input</a>; for running commands rather than choosing a value, <a href="/lab/slant/docs/command-bar">Command bar</a>. It is drawn as an <a href="/lab/slant/docs/input-group">Input group</a>.</p>
  </>,
}

export default page
