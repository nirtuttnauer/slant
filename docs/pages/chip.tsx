import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button, Chip, Row, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const states = [
  { tone: 'accent', indicator: 'dots', label: 'Working' },
  { tone: 'warning', indicator: 'pulse', label: 'Waiting on you' },
  { tone: 'danger', indicator: 'pixel', label: 'Stalled' },
  { tone: 'success', indicator: 'check', label: 'Done' },
] as const

const topics = ['Design', 'Web', 'iOS', 'Infra']
const allTags = ['urgent', 'needs review', 'v0.5']

// Every indicator as a plain span, a chip with an onClick that steps through
// the states, selectable filter chips, and removable tags. Removing a tag moves
// focus to the next tag's ×, the last one's at the end, or Restore once none are left.
function Demo() {
  const id = useId()
  const [state, setState] = useState(0)
  const current = states[state]
  const [chosen, setChosen] = useState(['Design'])
  const [tags, setTags] = useState(allTags)
  const tagRow = useRef<HTMLElement>(null)
  const toggle = (topic: string, on: boolean) => setChosen(previous => topics.filter(item => item === topic ? on : previous.includes(item)))
  // Render the new tags at once, then focus the button now at `index` in the row (or the last one).
  const setTagsAndFocus = (next: string[], index: number) => {
    flushSync(() => setTags(next))
    const buttons = tagRow.current?.querySelectorAll('button') ?? []
    buttons[Math.min(index, buttons.length - 1)]?.focus()
  }
  const remove = (tag: string) => setTagsAndFocus(tags.filter(item => item !== tag), tags.indexOf(tag))
  const restore = () => setTagsAndFocus(allTags, 0)
  return <Stack gap={14}>
    <Row>
      {states.map(item => <Chip key={item.label} tone={item.tone} indicator={item.indicator}>{item.label}</Chip>)}
      <Chip>Queued</Chip>
    </Row>
    <Row><Text muted>Press to change the state:</Text><Chip tone={current.tone} indicator={current.indicator} onClick={() => setState((state + 1) % states.length)} aria-label={`${current.label}. Change state`}>{current.label}</Chip></Row>
    <Row role="group" aria-labelledby={`${id}-filter`}>
      <Text id={`${id}-filter`} muted>Filter</Text>
      {topics.map(topic => <Chip key={topic} selected={chosen.includes(topic)} onSelectedChange={on => toggle(topic, on)}>{topic}</Chip>)}
    </Row>
    <Row ref={tagRow} role="group" aria-labelledby={`${id}-tags`}>
      <Text id={`${id}-tags`} muted>Tags</Text>
      {tags.map(tag => <Chip key={tag} onRemove={() => remove(tag)}>{tag}</Chip>)}
      {tags.length === 0 && <Button size="sm" variant="ghost" onClick={restore}>Restore</Button>}
    </Row>
    <Text variant="hint">Showing {chosen.length ? chosen.join(', ') : 'every topic'}. Backspace or Delete on a tag removes it.</Text>
  </Stack>
}

// Chip: a status with a live indicator; a button, a filter you select, or a tag you remove.
const page: DocPage = {
  Demo,
  piece: pieceById('status'),
  usage: `import { Chip } from '@tutn/slant'

// A status: a span with a leading indicator in the chip's tone.
<Chip tone="accent" indicator="dots">Working</Chip>
<Chip tone="warning" indicator="pulse">Waiting on you</Chip>
<Chip tone="danger" indicator="pixel">Stalled</Chip>
<Chip tone="success" indicator="check">Done</Chip>
<Chip>Queued</Chip>                  // neutral, no indicator

// With onClick it renders a <button type="button">.
<Chip tone={look.tone} indicator={look.indicator} onClick={advance}
  aria-label={\`\${label}. Change state\`}>{label}</Chip>

// Selectable: a toggle button (aria-pressed) with a check while selected.
<Chip selected={design} onSelectedChange={setDesign}>Design</Chip>
<Chip defaultSelected>Web</Chip>     // uncontrolled

// Removable: a × button named "Remove urgent". Backspace and Delete remove too.
<Chip onRemove={() => setTags(tags.filter(tag => tag !== 'urgent'))}>urgent</Chip>
<Chip removeLabel="Retirer" onRemove={drop}>web</Chip>   // "Retirer web"

// Both: two sibling buttons in one span, the chip's own and the ×.
<Chip selected={ios} onSelectedChange={setIos} onRemove={removeIos}>iOS</Chip>`,
  components: ['Chip'],
  props: [
    { name: 'onClick', type: 'MouseEventHandler', description: 'Makes the chip a <button type="button">. On a selectable chip it runs before the toggle; call preventDefault to keep the state.' },
    { name: '…rest', type: 'ButtonHTMLAttributes', description: 'className, style, aria-* and every other attribute go on the root, and so does the ref. The root is a <span>; with onClick or selectable, a <button>; removable, the <span> that holds the buttons, so there they don\'t reach the chip\'s own button.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves to the chip\'s buttons: the chip itself when it has an onClick or is selectable, then its ×. A status chip is not focusable.' },
    { keys: 'Enter / Space', does: 'presses the focused button: runs onClick, selects or deselects, or removes' },
    { keys: 'Backspace / Delete', does: 'on either of a removable chip\'s buttons, calls onRemove' },
  ],
  a11y: [
    'Every indicator is decorative (`aria-hidden`): the dots, the pixel, the pulse and the check. The text says the state, so it reads the same without colour or motion.',
    'Without a handler a chip is a `<span>` with no role, read in line. With `onClick` it is a native `<button type="button">`: focusable, pressed with Enter or Space, and it never submits a form.',
    'A selectable chip is a toggle button: `aria-pressed` says whether it is selected, so keep its text the same in both states.',
    'The × is named by `aria-labelledby` from a hidden "Remove" and the chip\'s text: "Remove urgent". `removeLabel`, or the root\'s `messages.remove`, translates the word.',
    'When a chip removes itself, its button goes with it: move focus to the next chip, or to the field that adds tags. The demo focuses the next tag\'s ×, and Restore once none are left.',
    'When the text alone doesn\'t say what pressing does, add an `aria-label` that starts with the visible text: "Working. Change state".',
    'The dots and the pulse stop under `prefers-reduced-motion: reduce`.',
  ],
  notes: <>
    <h3>Shapes</h3>
    <p>The props pick the element. With no handler a chip is a <code>span</code>, and <code>onClick</code> makes it a <code>button</code>. Any of <code>selected</code>, <code>defaultSelected</code> or <code>onSelectedChange</code> makes it a toggle button: selected, it takes the accent's soft fill and border and shows a check, unless you set an <code>indicator</code>. <code>onRemove</code> adds a × button after the text. A removable chip that is also clickable or selectable is a <code>span</code> holding two sibling buttons, the chip's own and the ×, so no button sits inside another. The ref always reaches the outermost element.</p>
    <p>For a set of filters with one tab stop and arrow keys, use a <a href="/lab/slant/docs/toggle-group">ToggleGroup</a>. For a static label, use a <a href="/lab/slant/docs/badge">Badge</a>.</p>
  </>,
  related: ['badge', 'toggle-group', 'typing-dots', 'pixel'],
}

export default page
