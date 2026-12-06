import { Badge, HoverCard, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

// Links in a sentence need more than colour to stand out.
const link = { textDecoration: 'underline', textUnderlineOffset: 2 } as const
const docs = (slug: string) => `/lab/slant/docs/${slug}`

const previews = [
  {
    slug: 'tooltip', title: 'Tooltip', description: 'A short description on hover and focus, never the only label.',
    related: [{ slug: 'popover', title: 'Popover' }, { slug: 'kbd', title: 'Kbd' }],
  },
  {
    slug: 'popover', title: 'Popover', description: 'A panel anchored to its trigger that flips to stay in view.',
    related: [{ slug: 'dialog', title: 'Dialog' }, { slug: 'menu', title: 'Menu' }],
  },
]

// A link that previews the docs page it leads to. The card repeats what the
// page says, so nothing is lost on a touch screen, where it never opens.
function Preview({ slug }: { slug: string }) {
  const page = previews.find(item => item.slug === slug)
  if (!page) return null
  return <HoverCard>
    <HoverCard.Trigger asChild><a href={docs(page.slug)} style={link}>{page.title}</a></HoverCard.Trigger>
    <HoverCard.Content label={`${page.title} docs`}>
      <Stack gap={8}>
        <Row justify="between" gap={12}>
          <Text variant="title" as="span">{page.title}</Text>
          <Badge>Overlays</Badge>
        </Row>
        <Text muted>{page.description}</Text>
        <Row gap={10}>
          <Text variant="hint" as="span">Related</Text>
          {page.related.map(item => <a key={item.slug} href={docs(item.slug)} style={link}>{item.title}</a>)}
        </Row>
      </Stack>
    </HoverCard.Content>
  </HoverCard>
}

// Two links in a sentence, each previewing its page: rest the pointer on one,
// or Tab to it and Tab again into the card.
function Demo() {
  return <Stack gap={14}>
    <Text>Pick a <Preview slug="tooltip" /> to say a word about a control, and a <Preview slug="popover" /> for a panel that opens on a press.</Text>
    <Text variant="hint">Rest the pointer on a link, or Tab to it; Tab again moves into the card. Once one card is open, the next opens without the wait.</Text>
  </Stack>
}

// HoverCard: a rich preview on hover and keyboard focus.
const page: DocPage = {
  Demo,
  usage: `import { Avatar, HoverCard, Text } from '@tutn/slant'

// The root renders no element: it holds the state and ties the parts together.
// The trigger is your link (asChild); the card holds anything, links included.
<HoverCard>
  <HoverCard.Trigger asChild><a href="/people/ada">@ada</a></HoverCard.Trigger>
  <HoverCard.Content label="Ada Lovelace">
    <Avatar name="Ada Lovelace" />
    <Text>Design systems · <a href="/people/ada/reviews">12 reviews</a></Text>
  </HoverCard.Content>
</HoverCard>

// A commit on its hash: open sooner, above the line.
<HoverCard openDelay={300} placement="top-start">
  <HoverCard.Trigger asChild><a href={commitUrl}>4f2c9e1</a></HoverCard.Trigger>
  <HoverCard.Content label="Commit 4f2c9e1"><CommitSummary /></HoverCard.Content>
</HoverCard>

// It keeps its own open state, starting from defaultOpen; pass open and
// onOpenChange to control it, and disabled while something else owns the
// pointer (a drag, an open menu).
<HoverCard open={open} onOpenChange={setOpen} disabled={dragging}>
  <HoverCard.Trigger>Ada Lovelace</HoverCard.Trigger>
  <HoverCard.Content>…</HoverCard.Content>
</HoverCard>`,
  components: ['HoverCard'],
  props: [
    { name: 'HoverCard.Trigger', type: '{ asChild?: boolean } & HTMLAttributes<HTMLElement>', description: 'What the pointer rests on and keyboard focus lands on: a <span> by default, or with asChild its single child (a link, a button), which keeps its own look and tab stop. A bare span gets tabIndex={0} and a dotted underline, so it can be reached by keyboard; prefer a link or a button. The ref, className, style and other attributes reach the element. Your handlers run first, and a preventDefault in one skips the card’s own.' },
    { name: 'HoverCard.Content', type: '{ label?: string } & HTMLAttributes<HTMLDivElement>', description: 'The card (role="dialog", not modal), rendered in a portal only while open. Named by label, else by the trigger’s text. The ref, className, style and other attributes go on the card element.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'HoverCard itself renders nothing, so it takes no attributes; each part forwards its own to its element.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'onto the trigger, opens the card after openDelay; focus stays on the trigger' },
    { keys: 'Tab', does: 'on the trigger of an open card, moves to the card’s first link or control' },
    { keys: 'Tab / Shift+Tab', does: 'moves through the card; past its last stop, closes it and goes on to what follows the trigger; before its first, back to the trigger' },
    { keys: 'Escape', does: 'closes the card; focus inside it goes back to the trigger, focus anywhere else stays put' },
    { keys: 'Enter', does: 'on a link or button trigger, follows it and closes the card' },
  ],
  a11y: [
    'The card is a non-modal dialog (`role="dialog"`) named by `label`, else by the trigger’s text through `aria-labelledby`. Opening it moves no focus and traps nothing.',
    'The trigger gets no ARIA of its own: a hover card is supplementary, so a link stays a link. A screen reader hears nothing when the card opens, and a touch never opens it, so the card must only repeat what the trigger leads to, such as the page behind the link.',
    'Keyboard focus (`:focus-visible`) opens it as resting the pointer does; a click or a tap does not. While it is open, Tab from the trigger moves into it, so its links are in reach.',
    'It meets WCAG 1.4.13: Escape dismisses it without moving the pointer, the pointer can cross onto the card and stay there, and it stays open until the pointer and focus have left both the trigger and the card.',
    'Use a link or a button as the trigger, with asChild. A bare span takes `tabIndex={0}` so the keyboard can reach it, but it announces no role.',
  ],
  notes: <>
    <h3>Opening and closing</h3>
    <p>The card opens when a mouse or pen rests on the trigger for <code>openDelay</code> (500ms), or keyboard focus lands on it for as long. It stays while the pointer is on the trigger or the card, or focus is in either, and closes <code>closeDelay</code> (300ms) after both are left, time enough to cross the gap onto the card. While one hover card is open, or for a moment after it closed, the next opens without the wait and the first closes at once, so a pointer moving down a list of names meets one card at a time. A press on the trigger, following its link, closes the card and drops an open that was still waiting; a press outside closes it too. <code>disabled</code> keeps it from opening and closes an open one, and the trigger keeps working.</p>
    <h3>Never the only path</h3>
    <p>Touch screens have no hover, and a screen reader isn’t told the card opened, so anything in a card must also be reachable without it: the person’s page behind the name, the commit behind the hash. Use it to save a trip, never to hold the only copy. For content the reader asks for, use a <a href="/lab/slant/docs/popover">Popover</a>, which opens on a press; for a few words about a control, a <a href="/lab/slant/docs/tooltip">Tooltip</a>.</p>
    <h3>Placement</h3>
    <p>The card renders in a portal at the end of the body, carrying its root’s theme, direction and density, so no <code>overflow</code> or stacking context clips it. It hangs from the side <code>placement</code> names (<code>bottom-start</code>), <code>offset</code> pixels away, flips to the other side when that one lacks room, slides along it to stay in view, and follows the trigger when anything scrolls. Inside a Dialog it renders in the dialog, and a tooltip or menu opened inside the card renders beside it, so the pointer and focus on one count as on the card. It shares Popover’s surface and rises in quickly, or simply appears under reduced motion.</p>
  </>,
  related: ['tooltip', 'popover', 'avatar', 'conventions'],
}

export default page
