import { useEffect, useRef, useState } from 'react'
import { Message, PromptInput, Stack, Thread, type PromptAttachment, type PromptChip, type PromptSubmitDetail, type PromptTrigger } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

type Line = { id: number; author: 'user' | 'assistant'; text: string }

const models = [{ id: 'fast', label: 'Fast' }, { id: 'balanced', label: 'Balanced' }, { id: 'deep', label: 'Deep' }]

const replies = [
  'The build failed at step 3: a missing env var. I drafted the fix.',
  'Done. The checkpoint is saved and the handoff is written.',
  'I opened a draft PR and listed what changed.',
]

// `@` mentions a person or a file as a chip; `/` starts the draft with a command, as text.
const triggers: PromptTrigger[] = [
  { char: '@', label: 'People and files', options: [
    { value: 'ada', label: 'Ada Lovelace', description: 'Owns the build' },
    { value: 'grace', label: 'Grace Hopper', description: 'Reviews releases' },
    { value: 'build.log', label: 'build.log', description: 'Attached file' },
  ] },
  { char: '/', label: 'Commands', insert: 'text', options: [
    { value: 'review', label: '/review', textValue: 'review', description: 'Review the open diff' },
    { value: 'test', label: '/test', textValue: 'test', description: 'Run the failing tests' },
    { value: 'explain', label: '/explain', textValue: 'explain', description: 'Explain the last error' },
  ] },
]

// The canned reply: a command's, else the next in turn, naming whoever was mentioned.
const commandReplies: Record<string, string> = {
  '/review': 'Reviewed the diff: two nits, no blockers.',
  '/test': 'Ran the failing test: it passes with the env var set.',
  '/explain': 'The error means the build ran without DATABASE_URL.',
}
const replyTo = (text: string, chips: readonly PromptChip[], turn: number) => {
  const reply = commandReplies[text.split(/\s/)[0]] ?? replies[turn % replies.length]
  return chips.length ? `${reply} I looped in ${chips.map(chip => chip.label).join(' and ')}.` : reply
}

// The type tag a file's box shows: its extension, "build.log" → "LOG".
const typeOf = (name: string) => (name.includes('.') ? name.slice(name.lastIndexOf('.') + 1, name.lastIndexOf('.') + 5) : '').toUpperCase() || 'FILE'
// A file's size, rounded: "18 KB", "2.4 MB".
const sizeOf = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`

// A composer under a short log: send a message and the button turns into
// Stop while the canned reply is written; attach files (nothing uploads) and
// remove them; pick a model in the toolbar; type @ to mention someone, or /
// at the start for a command.
function Demo() {
  const [lines, setLines] = useState<Line[]>([{ id: 1, author: 'assistant', text: 'Ask about the build, attach a log, mention someone with @, or start with / for a command.' }])
  const [files, setFiles] = useState<PromptAttachment[]>([{ id: 'seed', name: 'build.log', type: 'LOG', size: '18 KB', progress: 100 }])
  const [model, setModel] = useState('balanced')
  const [busy, setBusy] = useState(false)
  const next = useRef(2)
  const turn = useRef(0)
  const timer = useRef<number>()
  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Ids are taken outside the updaters, so StrictMode's second call adds nothing.
  const say = (author: Line['author'], text: string) => {
    const id = next.current++
    setLines(list => [...list, { id, author, text }])
  }
  const send = (text: string, detail?: PromptSubmitDetail) => {
    say('user', text)
    setFiles([])
    setBusy(true)
    timer.current = window.setTimeout(() => {
      say('assistant', replyTo(text, detail?.chips ?? [], turn.current++))
      setBusy(false)
    }, 1600)
  }
  const stop = () => {
    window.clearTimeout(timer.current)
    setBusy(false)
    say('assistant', 'Stopped.')
  }
  const attach = (picked: File[]) => {
    const added = picked.map(file => ({ id: `file-${next.current++}`, name: file.name, type: typeOf(file.name), size: sizeOf(file.size), progress: 100 }))
    setFiles(list => [...list, ...added])
  }

  return <Stack gap={12}>
    <Thread label="Conversation" maxHeight={180}>
      {lines.map(line => <Message key={line.id} author={line.author}>{line.text}</Message>)}
      {busy && <Message author="assistant" typing />}
    </Thread>
    <PromptInput onSubmit={send} busy={busy} onStop={stop} triggers={triggers}
      attachments={files} onRemoveAttachment={id => setFiles(list => list.filter(file => file.id !== id))}
      toolbar={<>
        <PromptInput.Attach onFiles={attach} />
        <PromptInput.Models models={models} value={model} onValueChange={setModel} />
      </>} />
  </Stack>
}

// Prompt input: a chat composer that grows to five lines, with attachments, a toolbar, and send that turns into stop.
const page: DocPage = {
  Demo,
  piece: pieceById('assistant'),
  usage: `import { PromptInput } from '@tutn/slant'

// Enter sends and Shift+Enter breaks the line. While busy, send turns into Stop.
<PromptInput onSubmit={send} busy={replying} onStop={cancel} />

// Attachments above the field, and a toolbar in the bar under it.
<PromptInput
  onSubmit={send}
  attachments={files} // { id, name, type, size?, progress, status?, statusText? }
  onRemoveAttachment={id => setFiles(list => list.filter(file => file.id !== id))}
  toolbar={<>
    <PromptInput.Attach onFiles={add} accept="image/*,.pdf" />
    <PromptInput.Models models={[{ id: 'fast', label: 'Fast' }, { id: 'deep', label: 'Deep' }]}
      value={model} onValueChange={setModel} />
  </>}
/>

// Trigger menus: @ inserts an atomic chip ("@Ada Lovelace "), / at the start
// plain text. With triggers, onSubmit also gets the draft's chips.
<PromptInput
  onSubmit={(text, detail) => send(text, detail?.chips ?? [])} // chips: { char, value, label }[]
  triggers={[
    { char: '@', label: 'People', options: people }, // ListOptions, plus an optional chipLabel
    { char: '/', label: 'Commands', options: commands, insert: 'text' },
  ]}
/>

// A server search, with controlled chips and draft.
<PromptInput value={draft} onValueChange={setDraft} chips={chips} onChipsChange={setChips}
  triggers={[{ char: '@', label: 'Files', options: results, filter: false, loading, onQueryChange: search }]} />`,
  components: ['PromptInput'],
  props: [
    { name: 'PromptInput.Attach onFiles', type: '(files: File[]) => void', required: true, description: 'Called with the picked files; the same file can be picked again.' },
    { name: 'PromptInput.Attach accept, multiple, label', type: 'string, boolean, string', default: 'any, true, messages.attachFiles', description: 'The picker\'s file types, more than one file, and the paperclip button\'s name. Ref and attributes go on the button.' },
    { name: 'PromptInput.Models models', type: 'readonly { id: string; label: string }[]', required: true, description: 'The models, as radio items in a Menu; the trigger shows the chosen one.' },
    { name: 'PromptInput.Models value, defaultValue, onValueChange, label', type: 'string, string, (id) => void, string', default: '—, the first model, —, messages.model', description: 'The chosen id, controlled or not, and the menu\'s name, read before the chosen model. Ref and attributes go on the Menu\'s wrapper.' },
    { name: 'PromptTrigger', type: '{ char; label; options; filter?; onQueryChange?; loading?; startOnly?; insert? }', description: 'One menu: its character, name and ListOptions (each with an optional chipLabel). filter: false plus onQueryChange and loading for a search of your own.' },
    { name: '…rest', type: 'Omit<FormHTMLAttributes, \'onSubmit\' | \'children\' | \'defaultValue\'>', description: 'className, style, other attributes and the ref go on the <form>. Reach the textarea with textareaRef.' },
  ],
  keyboard: [
    { keys: 'Enter', does: 'in the field, sends the draft; nothing when it is empty or while busy' },
    { keys: 'Shift + Enter', does: 'in the field, breaks the line' },
    { keys: 'Escape', does: 'in the field while busy, stops the reply' },
    { keys: 'Tab', does: 'moves from the field to the toolbar and the send button' },
    { keys: 'Enter / Space', does: 'on the send button, sends; on Stop, stops' },
    { keys: '↓ / ↑', does: 'on the model trigger, opens the menu on the chosen model, or on the last' },
    { keys: '@ or /', does: 'starting a word (/ only at the start), opens that trigger\'s menu; what follows filters it' },
    { keys: '↓ / ↑', does: 'with a menu open, moves the active option, wrapping' },
    { keys: 'Enter / Tab', does: 'with a menu open, picks the active option instead of sending' },
    { keys: 'Escape', does: 'with a menu open, closes only the menu; a reply goes on' },
    { keys: 'Space', does: 'ends the trigger word and closes its menu' },
    { keys: 'Backspace / Delete', does: 'next to a chip, removes it whole; ← and → step over it' },
  ],
  a11y: [
    'The field is a textarea named by `label` ("Message"); the placeholder is only a hint.',
    'Send and Stop are one button: its name changes from "Send" to "Stop" and back, and focus stays on it. An empty draft makes it `aria-disabled` rather than disabled, so a reader who just sent with it keeps their place.',
    'Enter that commits an IME composition never sends.',
    'The attach button is named "Attach files". The file input it opens is hidden, out of the tab order and the accessibility tree.',
    'The model trigger reads the menu\'s name before the chosen model ("Model, Fast"); its menu holds radio items and opens on the chosen one.',
    'Each attachment is a FileItem. Its remove button is named "Remove <name>", and focus moves to the field when it is pressed.',
    'The whole surface takes the focus ring while anything inside it has focus.',
    'Announcing replies is the job of the Thread above, a `role="log"`, not the composer\'s.',
    'A trigger\'s menu is a `listbox` named by its `label`, and focus stays in the field, which has `aria-autocomplete="list"`, `aria-haspopup="listbox"`, `aria-controls` and `aria-activedescendant` while it is open (no `combobox` role or `aria-expanded`, which a textarea can\'t take).',
    'The match count is announced once typing pauses ("3 results"); with none the menu says "No results for …", and while loading it is `aria-busy`.',
    'A chip is plain text in the field, read like any other; the fill behind it is `aria-hidden`. Picking and deleting one are announced ("Ada Lovelace added", "Ada Lovelace removed").',
  ],
  notes: <>
    <p>The field grows from <code>rows</code> (1) to <code>maxRows</code> (5) lines, then scrolls; the first render, on the server too, is <code>rows</code> lines tall. Under right-to-left the toolbar sits on the right and send on the left, and the draft runs right to left.</p>
    <h3>Trigger menus</h3>
    <p>A trigger&rsquo;s character opens its menu when it starts a word, never inside one such as an email address; with <code>startOnly</code> (the default for <code>/</code>) only at the start of the draft. The menu opens above the surface, flips below when there is no room, and works inside a Dialog. Its first option is active, so Enter picks it, and a click picks one without taking focus from the field. A pick replaces the trigger word with the character, the option&rsquo;s text and a space; by default that text becomes a chip.</p>
    <h3>Chips</h3>
    <p>A chip is its text in the draft (<code>char + label</code>), so a form submit, copy and <code>value</code> carry it as text. A mirror of the field behind the transparent textarea marks it with a soft fill. Chips are atomic: Backspace or Delete next to one removes it whole, the arrows step over it, and a click inside one lands at its nearer edge; an edit that cuts into one drops the chip and keeps the text. Controlled, pass <code>chips</code> with a controlled <code>value</code>; a chip whose text leaves the draft is dropped. On send, <code>onSubmit(text, &#123; chips &#125;)</code> gets them in draft order. Without <code>triggers</code>, <code>chips</code> or <code>defaultChips</code>, onSubmit gets the text alone, as before.</p>
  </>,
  related: ['thread', 'message', 'menu', 'combobox'],
}

export default page
