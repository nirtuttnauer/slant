import { Sources, Stack, Text, type SourceItem } from '@tutn/slant'
import { pieceById } from '../pieces'
import type { DocPage } from '../types'

const sources: SourceItem[] = [
  {
    href: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/',
    title: 'Disclosure (Show/Hide) pattern',
    description: 'How a button shows and hides a section, and the keys it answers to.',
  },
  {
    href: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/ol',
    title: 'The ordered list element',
    description: 'Why a numbered list tells screen readers how many items there are.',
  },
  { href: '/lab/slant/docs/disclosure', title: 'Disclosure', site: 'Slant docs' },
]

// An answer with numbered citations, and the sources behind it folded under
// their count. Open it: the numbers match the citations, and each link opens
// in a new tab.
function Demo() {
  return <Stack gap={10}>
    <Text>A folded section is a button that says whether it is expanded [1]. Its sources read best as a numbered list, so a citation can point at one [2], as Slant’s Disclosure does [3].</Text>
    <Sources items={sources} external />
  </Stack>
}

// Sources: the citations behind an answer, folded under a count.
const page: DocPage = {
  Demo,
  piece: pieceById('assistant'),
  usage: `import { Sources, Text } from '@tutn/slant'

const sources = [
  { href: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/', title: 'Disclosure pattern',
    description: 'How a button shows and hides a section.' },
  // A relative link has no host to show, so name its site.
  { href: '/lab/slant/docs/disclosure', title: 'Disclosure', site: 'Slant docs' },
]

// Folded under "2 sources". Open, it is a numbered list in the order you
// pass, so "[2]" in the answer is the second.
<Sources items={sources} />

// Open each link in a new tab; screen readers hear "(opens in a new tab)".
<Sources items={sources} external />

// Your own title, open to start, and more after the list.
<Sources items={sources} title="Read more" defaultOpen>
  <Text variant="hint">Searched 14 pages.</Text>
</Sources>`,
  components: ['Sources'],
  // SourceItem's fields, which the generated table (props only) cannot see.
  props: [
    { name: 'item.href', type: 'string', required: true, description: 'Where the source lives: the link’s href.' },
    { name: 'item.title', type: 'ReactNode', required: true, description: 'The link’s text.' },
    { name: 'item.site', type: 'string', default: 'the host of href', description: 'Shown muted beside the link. A relative or malformed href has no host, so nothing shows unless you name the site.' },
    { name: 'item.description', type: 'ReactNode', description: 'A line quoted or summarised from the source, under the link.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'The ref, className, style and other attributes go on the root div. `open`, `defaultOpen`, `onOpenChange`, `heading`, `disabled` and `toggleProps` work as on Disclosure.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'focuses the toggle, then each link in turn while open' },
    { keys: 'Enter / Space', does: 'opens or folds the list' },
    { keys: 'Enter', does: 'follows the focused link' },
  ],
  a11y: [
    'The toggle is a button inside a heading (`heading`, an h3 by default), with `aria-expanded` and `aria-controls` on the panel, as Disclosure’s. It is named by the title alone: the site initials beside it are hidden from screen readers.',
    'The list is an `<ol>`, so screen readers hear how many sources there are and the number of each, which is the number a citation such as “[2]” refers to.',
    'Each link is named by its title. With `external`, it also says `messages.sourcesNewTab` (“(opens in a new tab)”) in hidden text, and the arrow icon after it is hidden.',
  ],
  notes: <>
    <h3>Sites</h3>
    <p>Each link shows its <code>site</code>, or else the host of its <code>href</code> (<code>developer.mozilla.org</code>). The host is read without a base URL, so the server and the browser render the same thing: a relative link, a malformed one or a <code>mailto:</code> link shows no site unless you name one. The folded title shows the first three distinct sites as initials.</p>
    <h3>Direction</h3>
    <p>The numbers sit at the inline start, the site follows the link, and the new-tab arrow turns to point the way the text runs, so under <code>dir="rtl"</code> the whole list mirrors.</p>
  </>,
  related: ['disclosure', 'reasoning', 'message', 'thread'],
}

export default page
