import { Button, CopyIcon, ExternalLinkIcon, LinkIcon, Row, Stack, Text, Tooltip } from '@tutn/slant'
import type { DocPage } from '../types'

// A toolbar of icon buttons, each named by its own aria-label and described by
// its tooltip, and a text button whose tooltip adds detail.
function Demo() {
  return <Stack gap={14}>
    <Row gap={4}>
      <Tooltip content="Copies the share link"><Button icon variant="ghost" aria-label="Copy link"><LinkIcon size={16} /></Button></Tooltip>
      <Tooltip content="Duplicates the task with its checklist"><Button icon variant="ghost" aria-label="Duplicate"><CopyIcon size={16} /></Button></Tooltip>
      <Tooltip content="Opens the task in a new tab"><Button icon variant="ghost" aria-label="Open in new tab"><ExternalLinkIcon size={16} /></Button></Tooltip>
      <Tooltip content="Saves a checkpoint you can return to" placement="bottom"><Button>Save checkpoint</Button></Tooltip>
    </Row>
    <Text variant="hint">Point at a button, or Tab to it. Once one tooltip shows, the next shows without the wait.</Text>
  </Stack>
}

// Tooltip: a description on hover and focus, never a label.
const page: DocPage = {
  Demo,
  usage: `import { Button, Tooltip } from '@tutn/slant'

// The tooltip describes; the trigger keeps its own name. An icon-only
// trigger needs its own aria-label.
<Tooltip content="Copies the share link">
  <Button icon aria-label="Copy link"><LinkIcon /></Button>
</Tooltip>

// It keeps its own state; pass open and onOpenChange to control it, or
// disabled to keep it from showing.
<Tooltip content="Saved 2 minutes ago" placement="bottom" delay={300} open={open} onOpenChange={setOpen}>
  <Button>Save</Button>
</Tooltip>`,
  components: ['Tooltip'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'The ref, id, className, style and other attributes go on the tooltip element (role="tooltip"), not the trigger. The trigger is your child element, which takes its own props.' },
  ],
  notes: <>
    <p>A tooltip only ever describes its trigger. The trigger’s <code>aria-describedby</code> gains the tooltip’s id, after any id it already had, and its accessible name stays its own: an icon-only button still needs an <code>aria-label</code>, and the tooltip should add something the name doesn’t say. The tooltip element is rendered even while hidden, so the description always resolves. Nothing interactive belongs in a tooltip; use a Popover for that.</p>
    <p>It shows after <code>delay</code> (500ms) when a mouse or pen rests on the trigger, or when the trigger gets keyboard focus (<code>:focus-visible</code>), so a click or a touch never brings it up. While one tooltip shows, or for a moment after it hid, the next shows without the wait and the first hides at once, so a pointer moving along a toolbar meets one at a time. It hides when the pointer leaves, after a short grace in which the pointer can move onto the tooltip and stay there; on blur; on a press of the trigger; and on Escape, which only the topmost layer answers, so Escape on a tooltip inside a popover or dialog hides the tooltip and leaves the rest open. <code>disabled</code> keeps it from showing and changes nothing else.</p>
    <p>The tooltip renders in a portal above popovers and menus, carrying its root’s theme and direction. It sits on the side <code>placement</code> names, flips when that side lacks room, slides to stay in view, and follows the trigger when anything scrolls.</p>
  </>,
}

export default page
