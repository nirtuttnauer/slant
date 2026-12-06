import { useId, useState } from 'react'
import { FilterIcon, Input, Popover, Row, Segmented, Stack, Switch, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const statuses = [{ value: 'open', label: 'Open' }, { value: 'done', label: 'Done' }, { value: 'all', label: 'All' }] as const
type Status = (typeof statuses)[number]['value']

// A filters panel: a few controls, applied as they change, and Done.
function Demo() {
  const [status, setStatus] = useState<Status>('open')
  const [assignee, setAssignee] = useState('')
  const [mine, setMine] = useState(false)
  const mineLabel = useId()
  const summary = [status === 'all' ? 'all tasks' : `${status} tasks`, assignee && `assigned to ${assignee}`, mine && 'mine only'].filter(Boolean).join(', ')
  return <Stack gap={14}>
    <Row>
      <Popover>
        <Popover.Trigger><FilterIcon size={14} /> Filters</Popover.Trigger>
        <Popover.Content>
          <Stack gap={12}>
            <Segmented label="Status" options={statuses} value={status} onValueChange={setStatus} />
            <Input aria-label="Assignee" placeholder="Assignee" value={assignee} onChange={event => setAssignee(event.target.value)} />
            <Row justify="between">
              <Text as="span" id={mineLabel}>Only mine</Text>
              <Switch aria-labelledby={mineLabel} checked={mine} onCheckedChange={setMine} />
            </Row>
            <Row justify="end"><Popover.Close variant="primary">Done</Popover.Close></Row>
          </Stack>
        </Popover.Content>
      </Popover>
    </Row>
    <Text muted aria-live="polite">Showing {summary}.</Text>
  </Stack>
}

// Popover: a non-modal panel anchored to a trigger.
const page: DocPage = {
  Demo,
  usage: `import { Popover } from '@tutn/slant'

// The root renders no element: it holds the state and ties the parts together.
<Popover placement="bottom-start">
  <Popover.Trigger>Filters</Popover.Trigger>
  <Popover.Content>
    <FilterFields />
    <Popover.Close variant="primary">Done</Popover.Close>
  </Popover.Content>
</Popover>

// It keeps its own open state, starting from defaultOpen; pass open and
// onOpenChange to control it.
<Popover open={open} onOpenChange={setOpen}>
  <Popover.Trigger asChild><a href="/share">Share</a></Popover.Trigger>
  <Popover.Content label="Share this task" initialFocus={linkField}>…</Popover.Content>
</Popover>`,
  components: ['Popover'],
  props: [
    { name: 'Popover.Trigger', type: 'ButtonProps', description: 'The Slant Button that opens and closes the panel; every Button prop works, asChild too. It carries aria-haspopup="dialog", aria-expanded and, while open, aria-controls. Your onClick runs first and can call preventDefault to stop the toggle. It is the anchor and where focus returns.' },
    { name: 'Popover.Content', type: '{ label?: string; initialFocus?: RefObject<HTMLElement | null> }', description: 'The panel (role="dialog"), rendered in a portal only while open. Named by label, else by the trigger’s text. initialFocus is where focus lands on opening; by default the first tabbable element, else the panel.' },
    { name: 'Popover.Close', type: 'ButtonProps', description: 'A Slant Button that closes the panel and returns focus to the trigger. Your onClick runs first and can call preventDefault to keep it open.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'Popover itself renders nothing, so it takes no attributes. Each part forwards its ref, className, style and other attributes to its own element: the trigger’s button, the panel’s div, the close button.' },
  ],
  notes: <>
    <p>Opening moves focus into the panel: to <code>initialFocus</code>, else the first tabbable element, else the panel itself. Escape closes it and returns focus to the trigger, as does <code>Popover.Close</code>. A press outside closes it and leaves focus where the press put it; focus moving anywhere outside closes it too. Tab moves through the panel as usual, and past its last control closes it and goes on to the control after the trigger (Shift+Tab before the first, to the control before it), so the portal costs nothing in the tab order.</p>
    <p>The panel is not modal: the page stays live around it, nothing traps focus, and the scroll is not locked. For a decision the reader must make before going on, use a Dialog. Escape closes only the topmost layer, so a tooltip or menu open inside the panel closes first.</p>
    <p>The panel renders in a portal at the end of the body, carrying its root’s theme, direction and density, so an <code>overflow: hidden</code> box or a stacking context around the trigger cannot clip it. It hangs from the side <code>placement</code> names, <code>offset</code> pixels away, flips to the other side when that one lacks room, slides along it to stay in view, and follows the trigger when anything scrolls. Start and end follow the text direction. Without <code>open</code> the popover keeps its own state, starting from <code>defaultOpen</code>.</p>
  </>,
}

export default page
