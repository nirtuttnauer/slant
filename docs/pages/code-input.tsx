import { useState } from 'react'
import { Badge, Button, CodeInput, Row, Stack, Text } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const length = 4

function Demo() {
  const [code, setCode] = useState('')
  const [accepted, setAccepted] = useState<string | null>(null)
  const remaining = length - code.replace(/\s/g, '').length
  return <Stack gap={14}>
    <div><Text variant="title">Enter the four digits</Text><Text variant="hint">Typing advances, Backspace steps back, pasting fills every box.</Text></div>
    <CodeInput length={length} value={code} onValueChange={value => { setCode(value); setAccepted(null) }} onComplete={setAccepted} label="Four-digit code" />
    <Row justify="between">
      <span aria-live="polite">{accepted ? <Badge tone="success">Code {accepted} accepted</Badge> : <Text muted>{remaining} to go</Text>}</span>
      <Button variant="ghost" size="sm" onClick={() => { setCode(''); setAccepted(null) }}>Clear</Button>
    </Row>
  </Stack>
}

// Code input: one-time-code entry with auto-advance, paste and a completion callback.
const page: DocPage = {
  Demo,
  piece: pieceById('code'),
  usage: `import { CodeInput } from '@tutn/slant'

// Uncontrolled: it keeps its own code, and a name submits it with the form.
<form action="/verify">
  <CodeInput name="code" onComplete={code => verify(code)} />
</form>

// Controlled: the code is a string, a space for each empty box inside it.
const [code, setCode] = useState('')
<CodeInput value={code} onValueChange={setCode} invalid={rejected} />

// A shorter code with its own labels.
<CodeInput length={4} label="PIN" digitLabel={index => \`PIN digit \${index + 1}\`} />`,
  components: ['CodeInput'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style and other attributes go on the group element, which also takes the ref.' },
  ],
  notes: <>
    <p>The value is a string with one character per box: a space stands for an empty box inside the code, and trailing empty boxes are left off, so <code>'12 4'</code> fills the first, second and fourth boxes. <code>onComplete</code> fires with the joined digits once every box holds one.</p>
    <p>The first box asks for <code>one-time-code</code> autocompletion, so phones can fill it from a text message. The labels default to the root’s <code>messages.verificationCode</code> and <code>messages.digit</code>.</p>
  </>,
}

export default page
