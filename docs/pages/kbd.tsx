import { useId, useState, type KeyboardEvent } from 'react'
import { Input, Kbd, List, ListItem, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const names: Record<string, string> = { ' ': 'Space', Escape: 'Esc', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }
const modifiers = ['Control', 'Alt', 'Shift', 'Meta']

// The keys of a keydown, modifiers first, as they would be written on a key cap.
function keysOf(event: KeyboardEvent) {
  const mac = /Mac|iPhone|iPad/.test(navigator.userAgent)
  const keys = [event.ctrlKey && 'Ctrl', event.altKey && (mac ? '⌥' : 'Alt'), event.shiftKey && 'Shift', event.metaKey && (mac ? '⌘' : 'Meta')]
  if (!modifiers.includes(event.key)) keys.push(event.key.length === 1 ? event.key.toUpperCase() : names[event.key] ?? event.key)
  return keys.filter((key): key is string => Boolean(key))
}

// Keys in a sentence, in a shortcut list, and a field that writes out whatever you press.
function Demo() {
  const id = useId()
  const [pressed, setPressed] = useState<string[]>([])
  return <Stack gap={14}>
    <Text>Press <Kbd>⌘</Kbd> <Kbd>K</Kbd> to open the command bar, and <Kbd>Esc</Kbd> to close it.</Text>
    <List>
      <ListItem size="sm"><Text>Save a checkpoint</Text><Kbd>⌘S</Kbd></ListItem>
      <ListItem size="sm"><Text>Next task</Text><Row gap={4}><Kbd>Ctrl</Kbd><Kbd>]</Kbd></Row></ListItem>
    </List>
    <Stack gap={6}>
      <Text as="label" variant="label" htmlFor={id}>Try a shortcut</Text>
      <Input id={id} readOnly placeholder="Focus here and press keys" onKeyDown={event => setPressed(keysOf(event))} />
      <Row gap={4} style={{ minBlockSize: 22 }}>
        {pressed.length ? pressed.map((key, index) => <Kbd key={index}>{key}</Kbd>) : <Text variant="hint">Nothing pressed yet.</Text>}
      </Row>
    </Stack>
  </Stack>
}

// Kbd: a keyboard key in text.
const page: DocPage = {
  Demo,
  usage: `import { Kbd, Text } from '@tutn/slant'

<Text>Press <Kbd>⌘</Kbd> <Kbd>K</Kbd> to open the command bar.</Text>

// One key or a whole shortcut: the children are the text on the key.
<Kbd>⌘K</Kbd>
<Kbd>Esc</Kbd>`,
  components: ['Kbd'],
  props: [
    { name: 'children', type: 'ReactNode', description: 'The key or shortcut as text: ⌘K, Esc, Ctrl.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style and every other attribute go on the <kbd>, and a ref reaches it.' },
  ],
  a11y: [
    'Renders a native `<kbd>`, so a screen reader reads the key as text, in line with the sentence around it.',
    'Screen readers say symbols such as ⌘, ⌥ and ⇧ differently, or skip them. Where the shortcut matters, name the keys in words too.',
    'Kbd only shows a key; it doesn\'t bind one. Handle the shortcut yourself, and announce it with `aria-keyshortcuts` on the control it triggers.',
  ],
  notes: <p>CommandBar draws its <code>shortcut</code> (⌘K by default) and each command's <code>hint</code> with Kbd.</p>,
  related: ['command-bar', 'text', 'visually-hidden', 'layout'],
}

export default page
