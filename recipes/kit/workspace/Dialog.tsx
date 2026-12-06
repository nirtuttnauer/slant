import { useId, useRef, useState, type FormEvent } from 'react'
import { Button, Dialog, Row } from '@tutn/slant'

// Aftur's sheets on Slant's Dialog: modal, focus-trapped, closed by Escape,
// and, for the plain dialog, by a press on the backdrop. Discard draft is an
// alertdialog whose safe answer takes focus first; its answers sit side by
// side. Each dialog's own buttons say what happened; any other way of closing
// counts as keeping the draft, or as canceling.
export default function ConfirmDialog() {
  const formId = useId()
  const keep = useRef<HTMLButtonElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [discarding, setDiscarding] = useState(false)
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [result, setResult] = useState('')

  const endDiscard = (outcome: string) => { setDiscarding(false); setResult(outcome) }
  const endCreate = (outcome: string) => { setCreating(false); setName(''); setResult(outcome) }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (name.trim()) endCreate(`Project “${name.trim()}” created.`)
  }

  return <div className="kw kw-dialogs" data-density="compact">
    <div className="kw-specimen" aria-hidden="true">
      <h3>Discard draft?</h3>
      <p>Your new ticket has unsaved changes.</p>
      <div className="kw-dialog-actions">
        <Button asChild><span>Keep editing</span></Button>
        <Button asChild tone="danger" variant="primary"><span>Discard draft</span></Button>
      </div>
    </div>
    <Row>
      <Dialog role="alertdialog" open={discarding} initialFocus={keep} trigger={<Button>Discard draft…</Button>}
        onOpenChange={open => open ? setDiscarding(true) : endDiscard('Kept editing.')}>
        <Dialog.Title>Discard draft?</Dialog.Title>
        <Dialog.Body>Your new ticket has unsaved changes.</Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close ref={keep}>Keep editing</Dialog.Close>
          <Button tone="danger" variant="primary" onClick={() => endDiscard('Draft discarded.')}>Discard draft</Button>
        </Dialog.Footer>
      </Dialog>
      <Dialog open={creating} initialFocus={field} trigger={<Button>New project…</Button>}
        onOpenChange={open => open ? setCreating(true) : endCreate('Canceled.')}>
        <Dialog.Title>New project</Dialog.Title>
        <Dialog.Body>
          <form id={formId} onSubmit={submit}>
            <label className="kw-labeled stacked">Name
              <span className="kw-field"><input ref={field} required maxLength={100} value={name} onChange={event => setName(event.target.value)} /></span>
            </label>
          </form>
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button type="submit" form={formId} variant="primary" disabled={!name.trim()}>Create project</Button>
        </Dialog.Footer>
      </Dialog>
    </Row>
    <p className="kw-hint" role="status">{result || 'Nothing opened yet.'}</p>
  </div>
}
