import { useState } from 'react'
import { Button, Drawer, Row, Segmented, Stack, Switch, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const layouts = [{ value: 'list', label: 'List' }, { value: 'board', label: 'Board' }] as const

// A side panel, a bottom sheet and a floating sheet, each keeping its own state.
function Demo() {
  const [last, setLast] = useState('')
  return <Stack gap={14}>
    <Row>
      <Drawer trigger={<Button>View options…</Button>}>
        <Drawer.Title>View options</Drawer.Title>
        <Drawer.Body>
          <Stack gap={14}>
            <Segmented options={layouts} defaultValue="list" label="Layout" />
            <Row><Switch defaultChecked aria-label="Show closed tickets" /><Text as="span">Show closed tickets</Text></Row>
          </Stack>
        </Drawer.Body>
        <Drawer.Footer><Drawer.Close variant="primary">Done</Drawer.Close></Drawer.Footer>
      </Drawer>
      <Drawer side="bottom" trigger={<Button>Share…</Button>}>
        <Drawer.Title>Share ticket</Drawer.Title>
        <Drawer.Body>Anyone in the workspace with the link can open it.</Drawer.Body>
        <Drawer.Footer>
          <Drawer.Close>Cancel</Drawer.Close>
          <Drawer.Close variant="primary" onClick={() => setLast('link copied')}>Copy link</Drawer.Close>
        </Drawer.Footer>
      </Drawer>
      <Drawer side="bottom" variant="floating" trigger={<Button>Quick actions…</Button>}>
        <Drawer.Title>Quick actions</Drawer.Title>
        <Drawer.Body>Drag the sheet down, press Escape or use the close button to dismiss it.</Drawer.Body>
        <Drawer.Footer>
          <Drawer.Close onClick={() => setLast('duplicated')}>Duplicate</Drawer.Close>
          <Drawer.Close variant="primary" onClick={() => setLast('assigned to you')}>Assign to me</Drawer.Close>
        </Drawer.Footer>
      </Drawer>
    </Row>
    <Text muted aria-live="polite">{last ? `Last action: ${last}` : 'Nothing done yet.'}</Text>
  </Stack>
}

// Drawer: Dialog's modal on a screen edge, attached or floating.
const page: DocPage = {
  Demo,
  usage: `import { Button, Drawer } from '@tutn/slant'

// The same parts and behaviour as Dialog, on the inline end by default. It
// keeps its own open state; pass open and onOpenChange to control it.
<Drawer trigger={<Button>View options…</Button>}>
  <Drawer.Title>View options</Drawer.Title>
  <Drawer.Body>…</Drawer.Body>
  <Drawer.Footer><Drawer.Close variant="primary">Done</Drawer.Close></Drawer.Footer>
</Drawer>

// A bottom sheet: full width, top corners rounded, a grab bar.
<Drawer side="bottom" open={open} onOpenChange={setOpen}>…</Drawer>

// Floating: clear of its edge with a close button, and a touch drag
// towards the edge dismisses it.
<Drawer side="bottom" variant="floating" trigger={<Button>Quick actions…</Button>}>…</Drawer>

// Size it with a custom property: a side drawer's width, a bottom sheet's height cap.
<Drawer style={{ '--sl-drawer-size': '480px' } as CSSProperties}>…</Drawer>`,
  components: ['Drawer'],
  props: [
    { name: 'Drawer.Title', type: 'HTMLAttributes<HTMLHeadingElement>', description: 'Dialog.Title: an h2 that names the drawer (aria-labelledby), unless label is given.' },
    { name: 'Drawer.Body', type: 'HTMLAttributes<HTMLDivElement>', description: 'Dialog.Body: the content, which fills the drawer’s height and scrolls.' },
    { name: 'Drawer.Footer', type: 'HTMLAttributes<HTMLDivElement>', description: 'Dialog.Footer: the actions, at the inline end, pinned to the bottom.' },
    { name: 'Drawer.Close', type: 'ButtonProps', description: 'Dialog.Close: a Slant Button that closes it. Its onClick runs first and can keep it open with preventDefault.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDialogElement>', description: 'className, style, other attributes and the ref go on the <dialog>. Each part forwards its ref and attributes to its own element.' },
  ],
  notes: <>
    <p>A drawer is a <a href="/lab/slant/docs/dialog">Dialog</a> placed on an edge: the same native modal in the top layer, the same parts (<code>Drawer.Title</code> is <code>Dialog.Title</code>), focus moving in on opening, Tab staying inside, focus returning on closing, the page locked behind it, and Escape or a press on the backdrop closing it. A menu or popover inside renders inside it.</p>
    <p><code>side</code> picks the edge. <code>start</code> and <code>end</code> are inline edges: a full-height panel that swaps sides on a right-to-left page, slides in from that side, and is <code>--sl-drawer-size</code> wide (360px). <code>bottom</code> is a bottom sheet across the full width, no taller than <code>--sl-drawer-size</code> (85% of the viewport), with a grab bar. Under reduced motion it appears without sliding.</p>
    <p><code>variant="floating"</code> stands clear of its edge by 12px (16px on wider screens), rounded on every corner. It adds a close button in its top inline-end corner, named by <code>dismissLabel</code>, and on touch screens a drag from anywhere outside its Body carries it towards its edge: let go past about a third of its size, or flick it, and it closes as Escape would; otherwise it springs back. A drag that starts in the Body scrolls the Body instead.</p>
  </>,
}

export default page
