import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Button, Checkbox, Dialog, Field, Row, Textarea, VisuallyHidden } from '@tutn/slant'

const limit = 500
// Within this many characters of the limit the count turns to the warning
// colour, and once typing pauses it is read out.
const near = 50
const charactersLeft = (count: number) => count === 0 ? 'No characters left.' : count === 1 ? '1 character left.' : `${count} characters left.`

// A feedback sheet on Slant's Dialog. Its body is a Textarea well: a recessed
// panel on the page colour, an inner hairline round a borderless Textarea that
// grows as you write, and the count in the well's bottom row. The count is the
// textarea's description, read with it; it is announced only near the limit,
// after a pause, never on every key. Send closes the sheet and thanks you;
// Cancel, Escape or the backdrop throw a draft away and say so, and an empty
// sheet closes without a word.
export default function Feedback() {
  const formId = useId()
  const field = useRef<HTMLTextAreaElement>(null)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [screenshot, setScreenshot] = useState(false)
  const [spoken, setSpoken] = useState('')
  const [result, setResult] = useState('')
  const blank = !text.trim()
  const left = limit - text.length

  useEffect(() => {
    if (left > near) { setSpoken(''); return }
    const timer = window.setTimeout(() => setSpoken(charactersLeft(left)), 600)
    return () => window.clearTimeout(timer)
  }, [left])

  const end = (outcome?: string) => {
    setOpen(false)
    setText('')
    setScreenshot(false)
    if (outcome) setResult(outcome)
  }
  const send = (event: FormEvent) => {
    event.preventDefault()
    if (!blank) end('Thanks, your feedback was sent.')
  }
  // Enter is a new line in the text; ⌘ or Ctrl with it sends.
  const keys = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return
    event.preventDefault()
    event.currentTarget.form?.requestSubmit()
  }

  return <div className="kw kw-feedback" data-density="compact">
    <Row>
      <Dialog open={open} initialFocus={field} trigger={<Button>Send feedback…</Button>}
        onOpenChange={next => next ? setOpen(true) : end(blank ? undefined : 'Feedback discarded.')}>
        <Dialog.Title>Send feedback</Dialog.Title>
        <Dialog.Body>
          <form id={formId} className="kw-feedback-form" onSubmit={send}>
            <Field>
              <Field.Label className="kw-feedback-label">Your feedback</Field.Label>
              <div className="kw-well">
                <Textarea ref={field} name="feedback" autosize rows={4} maxRows={10} maxLength={limit}
                  placeholder="What should we improve?" value={text} onChange={event => setText(event.target.value)} onKeyDown={keys} />
                <div className="kw-well-foot">
                  <Field.Description className="kw-well-count" data-near={left <= near ? '' : undefined}>
                    <span aria-hidden="true">{text.length} / {limit}</span>
                    <VisuallyHidden>{text.length} of {limit} characters</VisuallyHidden>
                  </Field.Description>
                  <VisuallyHidden aria-live="polite">{spoken}</VisuallyHidden>
                </div>
              </div>
            </Field>
            <Checkbox name="screenshot" checked={screenshot} onCheckedChange={setScreenshot}>Include a screenshot</Checkbox>
          </form>
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close>Cancel</Dialog.Close>
          <Button type="submit" form={formId} variant="primary" disabled={blank}>Send</Button>
        </Dialog.Footer>
      </Dialog>
    </Row>
    <p className="kw-hint" role="status">{result || 'Nothing sent yet.'}</p>
  </div>
}
