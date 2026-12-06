import { Button, Row, Stack, Text, Toaster, ToastProvider, useToast, type ToastInput } from '@tutn/slant'

const samples: Record<'success' | 'info' | 'error', ToastInput> = {
  success: { tone: 'success', title: 'Checkpoint saved', body: 'TASK-24 is ready to hand off.' },
  info: { tone: 'accent', title: 'Agent picked up the task', body: 'Review bot started on PR #218.' },
  error: { tone: 'danger', title: 'Upload failed', body: 'model-weights.safetensors. Try again.' },
}

function Queue() {
  const { push } = useToast()
  return <Stack>
    <Row>
      <Button onClick={() => push(samples.success)}>Success</Button>
      <Button onClick={() => push(samples.info)}>Info</Button>
      <Button onClick={() => push(samples.error)}>Error</Button>
    </Row>
    <Toaster empty={<Text muted className="rc-toasts-empty">Push a toast to see it here.</Text>} />
  </Stack>
}

// Toasts stack newest first, dismiss themselves after a few seconds (holding
// while you point at the stack or tab into it), and can be closed by hand.
// Errors are announced assertively; the rest politely.
export default function Toasts() {
  return <ToastProvider><Queue /></ToastProvider>
}
