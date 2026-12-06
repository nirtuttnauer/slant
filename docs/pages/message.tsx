import { useState } from 'react'
import { Message, Segmented, Stack, Text, Thread, type MessageRating } from '@tutn/slant'
import type { DocPage } from '../types'

const typists = [{ value: 'nobody', label: 'Nobody' }, { value: 'user', label: 'You' }, { value: 'assistant', label: 'Assistant' }] as const

const said: Record<'up' | 'down', string> = { up: 'good', down: 'bad' }

// Both authors, an answer of two paragraphs with copy, retry and rate under
// it, one message with its own authorLabel, and a typing bubble for whoever
// you pick.
function Demo() {
  const [typist, setTypist] = useState<typeof typists[number]['value']>('assistant')
  const [rating, setRating] = useState<MessageRating>(null)
  const [retries, setRetries] = useState(0)
  return <Stack gap={12}>
    <Segmented size="sm" options={typists} value={typist} onValueChange={setTypist} label="Who is typing" />
    <Thread label="Messages" maxHeight={340}>
      <Message author="assistant">Hi. What should the next session pick up?</Message>
      <Message author="user">Persist checkpoints for <code>TASK-24</code>.</Message>
      <Message author="assistant" copyable onRetry={() => setRetries(count => count + 1)} rating={rating} onRatingChange={setRating}>
        <Stack gap={6}>
          <Text>Saved a checkpoint after each step.</Text>
          <Text>The next session starts from step 3, with the failing test pinned.</Text>
        </Stack>
      </Message>
      <Message author="assistant" authorLabel="Review bot: " copyable>Two checks failed on the last run.</Message>
      {typist !== 'nobody' && <Message author={typist} typing />}
    </Thread>
    <Text variant="hint">
      {rating ? `You rated the answer ${said[rating]}.` : 'The answer is not rated.'} Retried {retries} {retries === 1 ? 'time' : 'times'}. The last bubble reads “Review bot: ” before its text instead of “Assistant: ”.
    </Text>
  </Stack>
}

// Message: one chat message, lined up and coloured by author, with actions under an answer.
const page: DocPage = {
  Demo,
  usage: `import { Button, CodeBlock, Message, Thread } from '@tutn/slant'

// author lines the bubble up and colours it. authorLabel replaces the hidden
// "Assistant: " prefix for one message. typing shows the dots instead of text.
<Thread label="Conversation">
  <Message author="assistant">Hi. What should the next session pick up?</Message>
  <Message author="user">Persist checkpoints for <code>TASK-24</code>.</Message>
  <Message author="assistant" authorLabel="Review bot: ">Two checks failed.</Message>
  {typing && <Message author="assistant" typing />}
</Thread>

// Under an assistant's answer, a row of actions: copy (the visible text, or
// copyText), retry, a good and a bad rating, then your own.
<Message author="assistant" copyable copyText={markdown} onRetry={regenerate}
  rating={rating} onRatingChange={setRating}
  actions={<Button variant="ghost" size="sm" onClick={share}>Share</Button>}>
  The next session starts from step 3.
</Message>

// The bubble is a <div>, so an answer can hold blocks: paragraphs, a code block.
<Message author="assistant" copyable defaultRating={null}>
  <p>Run the migration first:</p>
  <CodeBlock language="sh" code="npm run db:migrate" />
</Message>`,
  components: ['Message'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, the ref and other attributes reach the root <div>, which holds the bubble (sl-message-bubble) and, under an answer, the actions row (sl-message-actions).' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through an answer’s actions: Copy, Retry, Good response, Bad response, then your own' },
    { keys: 'Enter / Space', does: 'presses the focused action; on a rate button, presses it, or clears the rating if it was already pressed' },
  ],
  a11y: [
    'Each message starts with a visually hidden prefix, `messages.you` or `messages.assistant` (“You: ”, “Assistant: ”), so who said it is read aloud, not only shown by side and colour.',
    'A typing message is the typing dots as an image named `messages.youTyping` or `messages.assistantTyping` (“Assistant is typing”). It has no actions.',
    'The actions under an answer are a `role="group"` named `messages.messageActions` (“Message actions”). Each is an icon button with its own name: `messages.copy`, `messages.retry`, `messages.goodResponse`, `messages.badResponse`.',
    'The rate buttons are toggle buttons with `aria-pressed`: at most one is pressed, and pressing it again clears the rating to null.',
    'Copy says “Copied” through the root’s polite announcer once the clipboard has the text, and shows a check for a moment; if the browser refuses the write, nothing is said. It copies what the reader sees, leaving out the hidden author prefix and other screen-reader-only or aria-hidden text, unless you pass `copyText`.',
    'Messages rise in with a short animation, which stops when the reader prefers reduced motion.',
    'Rename the prefixes and the action names for one message with `authorLabel`, or for all of them on a `<Slant messages>` root.',
  ],
  notes: <>
    <p>The root is a <code>&lt;div&gt;</code> holding the bubble, so a message can carry blocks: paragraphs, a list, a <a href="/lab/slant/docs/code-block">code block</a>. Slant styles only its own parts, never the content you pass in, so give plain elements your own styles or use Slant’s <a href="/lab/slant/docs/text">Text</a> and <a href="/lab/slant/docs/stack">Stack</a>, as the demo does. The bubble shrinks to its content up to 85% of the thread; the actions sit under it at the start.</p>
    <p>A message lines up by author only inside a <a href="/lab/slant/docs/thread">Thread</a>; on its own it sits at the start. Actions show only under an assistant’s answer, never under the reader’s own messages or while typing.</p>
  </>,
  related: ['thread', 'marker', 'code-block', 'toggle-button', 'typing-dots', 'conventions'],
}

export default page
