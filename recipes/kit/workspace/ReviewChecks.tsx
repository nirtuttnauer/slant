import { useId, useState, type CSSProperties } from 'react'
import { Button, CheckIcon, CircleAlertIcon, CircleIcon, Text } from '@tutn/slant'
import { slug } from './parts'

const verdicts = [
  { name: 'Not checked', icon: CircleIcon },
  { name: 'Verified by you', icon: CheckIcon },
  { name: 'Needs work', icon: CircleAlertIcon },
] as const
type Verdict = typeof verdicts[number]['name']
const criteria = [
  'Restart recovery restores the last checkpoint.',
  'The handoff names the next concrete step.',
  'Two agents writing at once lose no saved state.',
]
type Outcome = { kind: 'accepted' | 'returned'; note: string } | null

// Aftur's review step: each completion criterion gets your verdict from a
// three-way segmented control, the outcome can be accepted only once every one
// is verified, and a note rides along when the task goes back to work.
export default function ReviewChecks() {
  const id = useId()
  const [checks, setChecks] = useState<Verdict[]>(criteria.map(() => 'Not checked'))
  const [note, setNote] = useState('')
  const [outcome, setOutcome] = useState<Outcome>(null)
  const verified = checks.filter(check => check === 'Verified by you').length
  const ready = verified === criteria.length

  const set = (index: number, verdict: Verdict) => setChecks(list => list.map((item, i) => i === index ? verdict : item))
  const reset = () => { setChecks(criteria.map(() => 'Not checked')); setNote(''); setOutcome(null) }

  return <div className="kw kw-review" data-density="compact">
    <div className="kw-review-head">
      <div><p className="kw-title-s">Completion criteria</p><Text muted>Your checks verify the outcome.</Text></div>
      <span className="kw-count" aria-hidden="true">{verified}/{criteria.length}</span>
    </div>
    <div className="kw-meter" role="progressbar" aria-label="Criteria verified" aria-valuemin={0} aria-valuemax={criteria.length} aria-valuenow={verified} aria-valuetext={`${verified} of ${criteria.length} verified`}
      style={{ '--value': `${(verified / criteria.length) * 100}%` } as CSSProperties} />
    <ul className="kw-checks">
      {criteria.map((criterion, index) => <li key={criterion} className={slug(checks[index])}>
        <div>
          <p id={`${id}-${index}`} className="kw-criterion">{criterion}</p>
          <p className="kw-verdict-text">{checks[index]}</p>
        </div>
        <div className="kw-seg" role="radiogroup" aria-labelledby={`${id}-${index}`}>
          {verdicts.map(({ name, icon: Icon }) => <label key={name} className={`kw-seg-item ${slug(name)}`} title={name}>
            <input type="radio" name={`${id}-${index}`} value={name} aria-label={name} checked={checks[index] === name} disabled={outcome !== null}
              onChange={() => set(index, name)} />
            <Icon size={14} aria-hidden="true" />
          </label>)}
        </div>
      </li>)}
    </ul>
    <details className="kw-note">
      <summary>Add review note</summary>
      <textarea className="kw-area" rows={2} aria-label="Review note" placeholder="Included when returning to work" value={note} disabled={outcome !== null} onChange={event => setNote(event.target.value)} />
    </details>

    {outcome
      ? <div className={`kw-outcome ${outcome.kind}`} role="status">
        <span><strong>{outcome.kind === 'accepted' ? 'Accepted' : 'Returned to work'}</strong>{outcome.note && ` · ${outcome.note}`}</span>
        <Button variant="ghost" onClick={reset}>Start over</Button>
      </div>
      : <div className="kw-review-actions">
        <Button variant="primary" disabled={!ready} aria-describedby={`${id}-hint`} onClick={() => setOutcome({ kind: 'accepted', note: `all ${criteria.length} criteria verified` })}>Accept outcome</Button>
        <Button onClick={() => setOutcome({ kind: 'returned', note: note.trim() })}>Return to work</Button>
        <p id={`${id}-hint`} className="kw-hint">{ready ? 'Every criterion is verified.' : 'Verify every criterion to accept.'}</p>
      </div>}
  </div>
}
