import { useId, useState, type FormEvent } from 'react'
import { Button, Input, Row, Slider, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

// A form built from stacks: the slider sets the outer gap, each field is a
// tighter stack of its own, and the button sits in a Row to keep its width.
function Demo() {
  const id = useId()
  const [gap, setGap] = useState(16)
  const [created, setCreated] = useState('')
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setCreated(String(new FormData(event.currentTarget).get('title') || 'Untitled'))
  }
  return <Stack gap={20}>
    <Slider label="Gap" min={0} max={32} step={2} value={gap} onValueChange={setGap} format={value => `${value}px`} />
    <Stack as="form" gap={gap} aria-label="New task" onSubmit={submit}>
      <Stack gap={6}><Text as="label" variant="label" htmlFor={`${id}-title`}>Title</Text><Input id={`${id}-title`} name="title" defaultValue="Draft the handoff" /></Stack>
      <Stack gap={6}><Text as="label" variant="label" htmlFor={`${id}-branch`}>Branch</Text><Input id={`${id}-branch`} name="branch" mono defaultValue="task-24-handoff" /></Stack>
      <Row justify="between"><Text variant="hint" role="status">{created && `Created “${created}”.`}</Text><Button type="submit" variant="primary">Create task</Button></Row>
    </Stack>
    <Text variant="mono" muted as="p">{`<Stack as="form" gap={${gap}}>`}</Text>
  </Stack>
}

// Stack: children in a column with a gap.
const page: DocPage = {
  Demo,
  usage: `import { Badge, Button, Input, Row, Stack, Text } from '@tutn/slant'

// Children in a column, 10px apart.
<Stack>
  <Text variant="title">Notifications</Text>
  <Text muted>Choose what you hear about.</Text>
</Stack>

// gap is in pixels. Nest a tight stack in a loose one to group a label with its field.
<Stack as="form" gap={16} onSubmit={create}>
  <Stack gap={6}>
    <Text as="label" variant="label" htmlFor="title">Title</Text>
    <Input id="title" name="title" />
  </Stack>
  {/* Children stretch to the column; a Row keeps the button its own width. */}
  <Row justify="end"><Button type="submit" variant="primary">Create task</Button></Row>
</Stack>

// as="ul" keeps list semantics without bullets or padding; each child is an li.
<Stack as="ul" role="list" gap={4}>
  {tags.map(tag => <li key={tag}><Badge>{tag}</Badge></li>)}
</Stack>`,
  components: ['Stack'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLElement>', description: 'className, style, id, aria-* and handlers go on the root element, and so does the ref. A gap in style wins over the gap prop.' },
  ],
  notes: <p>Stack is a one-column grid, so every child stretches to the column's width: inputs and cards fill it, and so does a Button placed directly inside. Put a button in a <a href="/lab/slant/docs/row">Row</a>, or give it <code>justify-self: start</code>, to keep its own width. Stack has no margin or padding of its own, so its spacing is the gap and nothing else.</p>,
  a11y: [
    'Stack adds no role. Pick `as` for what the content is: `form` for a form, `nav` for a group of links, `section` for a region with a heading, `ul` for a list.',
    'Children appear in DOM order, top to bottom, so the reading order and the Tab order match the screen.',
    'With `as="ul"` the bullets are gone, and Safari\'s VoiceOver stops announcing it as a list. Add `role="list"` where the item count matters.',
  ],
  related: ['row', 'card', 'list', 'layout'],
}

export default page
