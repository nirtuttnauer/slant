import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Button, Checkbox, EyeIcon, EyeOffIcon, Field, Input, InputGroup, RadioGroup, Text, ToggleButton } from '@tutn/slant'

const plans = [
  { value: 'solo', label: 'Solo', description: 'One workspace, local checkpoints', price: 'Free' },
  { value: 'studio', label: 'Studio', description: 'Unlimited workspaces, shared memory', price: '$12', period: '/mo' },
]
const options = plans.map(({ price, period, ...plan }) => ({
  ...plan,
  aside: <span className="rc-plan-price">{price}{period && <span className="rc-plan-period">{period}</span>}</span>,
}))

type Values = { name: string; email: string; password: string; plan: string; updates: boolean; terms: boolean }
const blank: Values = { name: '', email: '', password: '', plan: 'solo', updates: false, terms: false }

// What fails, keyed by the control's name, in the order the form shows them.
function problems(values: Values) {
  const found: Partial<Record<'name' | 'email' | 'password' | 'terms', string>> = {}
  const email = values.email.trim()
  if (!values.name.trim()) found.name = 'Enter your name.'
  if (!email) found.email = 'Enter your email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) found.email = 'Enter an email address like ada@example.com.'
  if (!values.password) found.password = 'Choose a password.'
  else if (values.password.length < 8) found.password = 'Use at least 8 characters.'
  if (!values.terms) found.terms = 'Agree to the terms to create an account.'
  return found
}

// A sign-up form built from Fields. Create account checks every field: each
// one that fails turns invalid and shows its error, focus moves to the first,
// and the status line counts them. After a first try the errors follow your edits.
export default function SignUpForm() {
  const [values, setValues] = useState(blank)
  const [checked, setChecked] = useState(false)
  const [created, setCreated] = useState<string | null>(null)
  const [reveal, setReveal] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const again = useRef<HTMLButtonElement>(null)
  const errors = checked ? problems(values) : {}
  const count = Object.keys(errors).length
  const update = (patch: Partial<Values>) => setValues(current => ({ ...current, ...patch }))

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const first = Object.keys(problems(values))[0]
    if (first) {
      // Render the errors before moving focus, so the control is already
      // invalid and described by its error when focus lands on it.
      flushSync(() => setChecked(true))
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
    } else {
      flushSync(() => setCreated(values.email.trim()))
      again.current?.focus()
    }
  }
  const startOver = () => {
    flushSync(() => {
      setValues(blank)
      setChecked(false)
      setCreated(null)
      setReveal(false)
    })
    form.current?.querySelector<HTMLElement>('[name="name"]')?.focus()
  }
  const plan = plans.find(item => item.value === values.plan) ?? plans[0]
  const status = created ? `Account created for ${created}.`
    : count ? `${count} ${count === 1 ? 'field needs' : 'fields need'} attention.` : ''

  return <form ref={form} className="rc-sign-up" noValidate onSubmit={submit} aria-label="Create an account">
    {created
      ? <div className="rc-sign-up-done">
        <Text variant="title">Welcome, {values.name.trim().split(/\s+/)[0]}</Text>
        <Text variant="mono" muted as="p">{created}</Text>
        <Text variant="hint">{plan.label} plan · {values.updates ? 'product updates on' : 'no product updates'}</Text>
      </div>
      : <>
        <Field required invalid={Boolean(errors.name)}>
          <Field.Label>Name</Field.Label>
          <Input name="name" autoComplete="name" value={values.name} onChange={event => update({ name: event.target.value })} />
          <Field.Error>{errors.name}</Field.Error>
        </Field>
        <Field required invalid={Boolean(errors.email)}>
          <Field.Label>Email</Field.Label>
          <Input name="email" type="email" autoComplete="email" spellCheck={false} value={values.email}
            onChange={event => update({ email: event.target.value })} />
          <Field.Description>We send a link to confirm it.</Field.Description>
          <Field.Error>{errors.email}</Field.Error>
        </Field>
        <Field required invalid={Boolean(errors.password)}>
          <Field.Label>Password</Field.Label>
          <InputGroup trailing={<ToggleButton icon size="sm" pressed={reveal} onPressedChange={setReveal} aria-label="Show password">
            {reveal ? <EyeOffIcon /> : <EyeIcon />}
          </ToggleButton>}>
            <Input name="password" type={reveal ? 'text' : 'password'} autoComplete="new-password" value={values.password}
              onChange={event => update({ password: event.target.value })} />
          </InputGroup>
          <Field.Description>At least 8 characters.</Field.Description>
          <Field.Error>{errors.password}</Field.Error>
        </Field>
        <Field>
          <Field.Label>Plan</Field.Label>
          <RadioGroup name="plan" variant="card" options={options} value={values.plan} onValueChange={value => update({ plan: value })} />
        </Field>
        <Checkbox name="updates" checked={values.updates} onCheckedChange={updates => update({ updates })}>Send me product updates</Checkbox>
        <Field required invalid={Boolean(errors.terms)}>
          <Checkbox name="terms" checked={values.terms} onCheckedChange={terms => update({ terms })}>I agree to the terms</Checkbox>
          <Field.Error>{errors.terms}</Field.Error>
        </Field>
      </>}
    <div className="rc-sign-up-foot">
      {/* Keyed apart: reusing one <button> would turn Start over into a submit
          button mid-click, and the click would submit the fresh form. */}
      {created
        ? <Button key="again" ref={again} className="rc-sign-up-again" onClick={startOver}>Start over</Button>
        : <Button key="submit" type="submit" variant="primary" fullWidth>Create account</Button>}
      <Text variant="hint" role="status">{status}</Text>
    </div>
  </form>
}
