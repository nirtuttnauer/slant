import { useEffect, useRef, useState } from 'react'
import { ArrowRightIcon, Button, CheckIcon, PlusIcon, Row, Stack, Text, TrashIcon } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

function Demo() {
  const [saving, setSaving] = useState(false)
  const timer = useRef<number>()
  useEffect(() => () => clearTimeout(timer.current), [])
  const save = () => { setSaving(true); timer.current = window.setTimeout(() => setSaving(false), 1500) }
  return <Stack gap={14}>
    <Row><Button variant="primary">Primary</Button><Button>Secondary</Button><Button variant="ghost">Ghost</Button></Row>
    <Row><Button variant="primary" tone="danger"><TrashIcon size={14} />Delete project</Button><Button tone="danger">Discard</Button><Button tone="success" variant="ghost">Approve</Button><Button tone="warning">Pause</Button></Row>
    <Row align="center"><Button variant="primary" size="sm">Small</Button><Button size="sm">Small</Button><Button size="lg" variant="primary">Large</Button><Button icon aria-label="Add"><PlusIcon size={14} /></Button><Button icon size="sm" variant="ghost" aria-label="Add"><PlusIcon size={13} /></Button></Row>
    <Row><Button variant="primary" loading={saving} onClick={save}>{saving ? 'Saving…' : 'Save checkpoint'}</Button><Button disabled>Disabled</Button><Button><CheckIcon size={14} />With icon</Button></Row>
    <Row><Button asChild variant="ghost"><a href="#usage">Jump to usage<ArrowRightIcon size={14} /></a></Button></Row>
    <Button fullWidth>Continue<ArrowRightIcon size={14} /></Button>
    <Text variant="hint">Buttons default to type="button"; pass type="submit" inside a form.</Text>
  </Stack>
}

// Button: variants, tones, sizes, icon buttons, loading, links.
const page: DocPage = {
  Demo,
  piece: pieceById('buttons'),
  usage: `import { Button } from '@tutn/slant'

<Button variant="primary">Deploy</Button>
<Button>Secondary</Button>
<Button variant="ghost" size="sm">Ghost</Button>
<Button variant="primary" size="lg">Get started</Button>

// tone is the colour: a danger fill is a destructive action.
<Button variant="primary" tone="danger">Delete project</Button>
<Button tone="danger">Discard draft</Button>

// Loading shows a small Spinner and sets aria-busy and aria-disabled. The
// button keeps focus, and clicks are ignored until it finishes.
<Button variant="primary" loading={saving} onClick={save}>{saving ? 'Saving…' : 'Save'}</Button>

// Icon-only buttons are square; give them a label.
<Button icon aria-label="Add"><PlusIcon /></Button>

// asChild renders your link (or a router's Link) with the button's look.
<Button asChild variant="primary"><a href="/docs">Read the docs</a></Button>

<Button fullWidth type="submit">Continue</Button>`,
  components: ['Button'],
  props: [
    { name: 'type', type: "'button' | 'submit' | 'reset'", default: "'button'", description: 'Never submits a form by accident. Not added with asChild.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'The native attribute: the button leaves the tab order. With asChild it becomes aria-disabled.' },
    { name: '…rest', type: 'ButtonHTMLAttributes', description: 'onClick, aria-* and every other button attribute pass through; a ref reaches the button element, or the child with asChild.' },
  ],
  notes: <p><code>loading</code> is not <code>disabled</code>: it keeps the button focused, so keyboard and screen reader users don't lose their place, and looks disabled through <code>aria-disabled</code>. Use <code>disabled</code> for a button that can't be used at all yet. The busy mark is a small, decorative <a href="/lab/slant/docs/spinner">Spinner</a> in the button's text colour; the label stays the button's name, so change it ("Saving…") if the wait needs words.</p>,
}

export default page
