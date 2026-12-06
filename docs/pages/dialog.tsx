import { useId, useRef, useState, type FormEvent } from 'react'
import { Button, Dialog, Input, Row, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

// A form dialog kept in state, an alert that keeps its own, and one whose
// answer waits for an acknowledgement.
function Demo() {
  const formId = useId(), fieldId = useId()
  const cancel = useRef<HTMLButtonElement>(null)
  const [branch, setBranch] = useState('feature/overlays')
  const [draft, setDraft] = useState(branch)
  const [renaming, setRenaming] = useState(false)
  const [last, setLast] = useState('')
  const rename = (open: boolean) => { setDraft(branch); setRenaming(open) }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    setBranch(draft.trim())
    setLast(`renamed to ${draft.trim()}`)
    setRenaming(false)
  }
  return <Stack gap={14}>
    <Row>
      <Dialog open={renaming} onOpenChange={rename} trigger={<Button>Rename…</Button>}>
        <Dialog.Title>Rename branch</Dialog.Title>
        <Dialog.Body>
          <form id={formId} onSubmit={submit}>
            <div style={{ display: 'grid', gap: 6 }}><label htmlFor={fieldId}>Name</label><Input id={fieldId} required value={draft} onChange={event => setDraft(event.target.value)} /></div>
          </form>
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button type="submit" form={formId} variant="primary" disabled={!draft.trim()}>Rename</Button>
        </Dialog.Footer>
      </Dialog>
      <Dialog role="alertdialog" initialFocus={cancel} trigger={<Button tone="danger">Delete branch…</Button>}>
        <Dialog.Title>Delete branch?</Dialog.Title>
        <Dialog.Body>{branch} and its 12 commits will be gone. This can’t be undone.</Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close ref={cancel}>Cancel</Dialog.Close>
          <Dialog.Close tone="danger" variant="primary" onClick={() => setLast(`deleted ${branch}`)}>Delete</Dialog.Close>
        </Dialog.Footer>
      </Dialog>
      <Dialog role="alertdialog" acknowledge="I understand that apps using this key stop working" trigger={<Button tone="danger" variant="ghost">Revoke key…</Button>}>
        <Dialog.Title>Revoke the deploy key?</Dialog.Title>
        <Dialog.Body>The key ending in 4f2a stops working at once, for every app that uses it.</Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <Dialog.Confirm tone="danger" onClick={() => setLast('revoked the deploy key')}>Revoke</Dialog.Confirm>
        </Dialog.Footer>
      </Dialog>
    </Row>
    <Text muted aria-live="polite">Branch {branch}{last ? ` · last action: ${last}` : ''}</Text>
  </Stack>
}

// Dialog: a modal on the native <dialog> element, and its alert variant.
const page: DocPage = {
  Demo,
  piece: pieceById('dialog'),
  usage: `import { Button, Dialog } from '@tutn/slant'

// It keeps its own open state: the trigger opens it, and Escape, the backdrop
// or a Dialog.Close closes it.
<Dialog trigger={<Button>Rename…</Button>}>
  <Dialog.Title>Rename branch</Dialog.Title>
  <Dialog.Body><form id="rename" onSubmit={save}>…</form></Dialog.Body>
  <Dialog.Footer>
    <Dialog.Close>Cancel</Dialog.Close>
    <Button type="submit" form="rename" variant="primary">Rename</Button>
  </Dialog.Footer>
</Dialog>

// An alert: the backdrop doesn't dismiss it, the Body is its description,
// and the answers sit side by side. Focus starts on the safe one.
const cancel = useRef<HTMLButtonElement>(null)
<Dialog role="alertdialog" initialFocus={cancel} trigger={<Button tone="danger">Delete branch…</Button>}>
  <Dialog.Title>Delete branch?</Dialog.Title>
  <Dialog.Body>feature/overlays and its 12 commits will be gone.</Dialog.Body>
  <Dialog.Footer>
    <Dialog.Close ref={cancel}>Cancel</Dialog.Close>
    <Dialog.Close tone="danger" variant="primary" onClick={remove}>Delete</Dialog.Close>
  </Dialog.Footer>
</Dialog>

// An answer that waits for an acknowledgement: Dialog.Confirm stays unavailable
// until the reader ticks the box the Footer shows, and the box is unticked
// again each time the dialog opens.
<Dialog role="alertdialog" acknowledge="I understand this deletes 14 files for good"
  trigger={<Button tone="danger">Delete folder…</Button>}>
  <Dialog.Title>Delete “Drafts”?</Dialog.Title>
  <Dialog.Body>The folder and everything in it are removed. This can’t be undone.</Dialog.Body>
  <Dialog.Footer>
    <Dialog.Close>Cancel</Dialog.Close>
    <Dialog.Confirm tone="danger" onClick={remove}>Delete</Dialog.Confirm>
  </Dialog.Footer>
</Dialog>

// The tick controlled: it keeps whatever you pass, across openings.
<Dialog acknowledge="I have a backup" acknowledged={backedUp} onAcknowledgedChange={setBackedUp}>…</Dialog>

// Controlled, with no trigger: open it from anywhere, name it with label.
<Dialog open={open} onOpenChange={setOpen} label="Edit details">…</Dialog>`,
  components: ['Dialog'],
  props: [
    { name: 'Dialog.Title', type: 'HTMLAttributes<HTMLHeadingElement>', description: 'An h2 that names the dialog (aria-labelledby), unless label is given.' },
    { name: 'Dialog.Body', type: 'HTMLAttributes<HTMLDivElement>', description: 'The content. It scrolls when the dialog runs out of height, and it describes an alertdialog (aria-describedby).' },
    { name: 'Dialog.Footer', type: 'HTMLAttributes<HTMLDivElement>', description: 'The actions, at the inline end. In an alertdialog, one row of equal columns across the panel. With acknowledge, the checkbox takes a row of its own (.sl-dialog-acknowledge) above them, and the actions move into .sl-dialog-answers, which keeps this layout.' },
    { name: 'Dialog.Close', type: 'ButtonProps', description: 'A Slant Button that closes the dialog. Its onClick runs first and can keep it open with preventDefault.' },
    { name: 'Dialog.Confirm', type: 'ButtonProps', description: 'The answer that goes ahead: a Slant Button, primary unless you set variant, that runs its onClick and then closes the dialog unless that called preventDefault. While an acknowledge is unticked it is aria-disabled and described by the acknowledgement, and a press does nothing (not even submit a form). Drawer has it too, as Drawer.Confirm.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDialogElement>', description: 'className, style, other attributes and the ref go on the <dialog>. Each part forwards its ref and attributes to its own element.' },
  ],
  keyboard: [
    { keys: 'Tab / Shift+Tab', does: 'moves through the dialog’s controls and wraps round; focus never reaches the page behind' },
    { keys: 'Escape', does: 'closes it, unless a menu or popover open inside takes it first' },
    { keys: 'Space', does: 'on the acknowledgement, ticks or unticks it' },
    { keys: 'Enter / Space', does: 'on Dialog.Close or Dialog.Confirm, answers and closes it; on a Confirm that waits for its acknowledgement, does nothing' },
  ],
  a11y: [
    'It is a native `<dialog>` opened with `showModal()`, so the browser treats it as modal: the rest of the page is inert and out of the accessibility tree while it is open.',
    'The Title names it (`aria-labelledby`), or `label` does. An alertdialog is also described by its Body (`aria-describedby`).',
    'Opening moves focus to `initialFocus`, else the first focusable element, else the panel; closing puts it back where it was, usually on the trigger, which says `aria-haspopup="dialog"`.',
    'The acknowledgement is a native checkbox named by `acknowledge`. By default it takes focus on opening, as the first control, so the reader meets the warning before the answer; don’t point `initialFocus` at Confirm.',
    'While it is unticked, Confirm is `aria-disabled` rather than `disabled`, so it stays in the tab order and is read as unavailable, and the acknowledgement’s words describe it (`aria-describedby`), so a screen reader says why. Ticked, the description goes.',
  ],
  notes: <>
    <p>It is the native <code>&lt;dialog&gt;</code> element opened with <code>showModal()</code>: the browser lifts it into the top layer, above every z-index, overflow box and transform, centres it, and makes the rest of the page inert. The element is always rendered, so content inside keeps its state between openings. Opening it moves focus to <code>initialFocus</code>, else the first focusable element inside, else the panel; Tab and Shift+Tab cycle inside it; closing it returns focus to the element that had it, usually the trigger. The page behind doesn’t scroll while it is open.</p>
    <p>Escape closes it, as does a press on the backdrop that starts and ends there, and any <code>Dialog.Close</code>. A menu, popover or tooltip open inside answers Escape first, and renders inside the dialog, so it shows above the backdrop and takes clicks. Controlled, it stays as <code>open</code> says: Escape only reports <code>onOpenChange(false)</code>. Without <code>open</code> it keeps its own state, starting from <code>defaultOpen</code>.</p>
    <p><code>role="alertdialog"</code> is for a question that must be answered. The backdrop leaves it open, its Body is read as its description, and the footer lays the answers out side by side in equal columns, like a system alert. Give the safe answer <code>initialFocus</code>.</p>

    <h3>Confirming with an acknowledgement</h3>
    <p>For an answer that can’t be taken back (deleting a project, revoking keys, an irreversible migration), pass <code>acknowledge</code>, the statement the reader must agree to, and answer with <code>Dialog.Confirm</code>. The Footer shows the statement as a checkbox in its own row above the answers, and Confirm waits until it is ticked: it looks dimmed and a press does nothing, but it keeps its place in the tab order. Ticked, Confirm runs its <code>onClick</code> and closes the dialog, as <code>Dialog.Close</code> does; <code>preventDefault</code> keeps it open. Without <code>acknowledge</code>, Confirm is simply a primary Close.</p>
    <p>Uncontrolled, the box goes back to <code>defaultAcknowledged</code> (unticked) each time the dialog opens, so every opening asks again, and the reset is reported through <code>onAcknowledgedChange</code>. Controlled with <code>acknowledged</code>, it keeps what you pass. It is meant for <code>role="alertdialog"</code>, where the backdrop can’t dismiss it, but works on a plain dialog and on a <a href="/lab/slant/docs/drawer">Drawer</a>, which has <code>Drawer.Confirm</code>. Leave <code>initialFocus</code> alone: focus then opens on the checkbox, so Space ticks it and Tab moves on to the answers.</p>
  </>,
  related: ['drawer', 'popover', 'checkbox', 'button'],
}

export default page
