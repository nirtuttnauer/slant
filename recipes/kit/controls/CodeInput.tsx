import { useRef, useState } from 'react'
import { Badge, Button, CodeInput, Row, Stack, Text } from '@tutn/slant'

const length = 6

// A six-digit verification code: typing advances, Backspace steps back, and
// pasting fills every box.
export default function VerificationCode() {
  const [code, setCode] = useState('482')
  const group = useRef<HTMLDivElement>(null)
  const remaining = length - code.replace(/\s/g, '').length
  return <Stack>
    <div>
      <Text variant="title">Check your email</Text>
      <Text muted>Enter the six digits we sent you.</Text>
    </div>
    <CodeInput ref={group} length={length} value={code} onValueChange={setCode} />
    <Row justify="between">
      <div aria-live="polite">
        {remaining ? <Text muted as="span">{remaining} to go</Text> : <Badge tone="success">Code accepted</Badge>}
      </div>
      <Button variant="ghost" onClick={() => { setCode(''); group.current?.querySelector('input')?.focus() }}>Clear</Button>
    </Row>
  </Stack>
}
