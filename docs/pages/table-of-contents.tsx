import { useId, useState } from 'react'
import { Stack, TableOfContents, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const sections = [
  { id: 'overview', label: 'Overview', level: 1, body: 'Slant is a React kit of themed components on one set of tokens, with keyboard and screen reader support built into every piece.' },
  { id: 'install', label: 'Install', level: 1, body: 'Add the package, then import its stylesheet once, at the root of the app. Wrap the app in a Slant root to pick a theme.' },
  { id: 'themes', label: 'Themes', level: 2, body: 'Four themes ship with the kit: Sage, Moon, Ember and Paper. A nested root switches the theme for its own subtree.' },
  { id: 'direction', label: 'Direction', level: 2, body: 'Under a right-to-left root the rails, chevrons and arrow keys mirror.' },
  { id: 'upgrade', label: 'Upgrade', level: 1, body: 'Read the changelog first.' },
] as const

// A release note in its own scroll container, with the contents beside it
// following that container (`root`), and the current section held by the demo.
function Demo() {
  const base = useId().replace(/[^\w-]/g, '')
  const id = (name: string) => `${base}-${name}`
  const items = sections.map(section => ({ id: id(section.id), label: section.label, level: section.level }))
  const [article, setArticle] = useState<HTMLElement | null>(null)
  const [current, setCurrent] = useState(() => id('overview'))
  const reading = items.find(item => item.id === current)?.label
  return <Stack gap={14}>
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 20 }}>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region needs keyboard focus */}
      <section ref={setArticle} tabIndex={0} aria-label="Release notes" style={{
        flex: '1 1 240px', height: 220, overflowY: 'auto', padding: '4px 16px 16px',
        border: '1px solid var(--sl-line)', borderRadius: 'var(--sl-radius)',
      }}>
        {sections.map(section => <div key={section.id} style={{ paddingBlock: '12px 28px' }}>
          <Text as={section.level === 1 ? 'h3' : 'h4'} variant="title" id={id(section.id)} style={{ scrollMarginTop: 12 }}>{section.label}</Text>
          <Text muted>{section.body}</Text>
        </div>)}
      </section>
      <TableOfContents items={items} root={article} value={current} onValueChange={setCurrent} style={{ flex: '0 1 160px' }} />
    </div>
    <Text variant="hint">Scroll the notes, or follow a link: the marker slides to the section you're reading{reading ? ` (now ${reading})` : ''}.</Text>
  </Stack>
}

// Table of contents: scroll-spy links to the page's sections.
const page: DocPage = {
  Demo,
  usage: `import { useState } from 'react'
import { TableOfContents } from '@tutn/slant'

// Each entry links to the element with its id; levels 2 and 3 indent.
const items = [
  { id: 'install', label: 'Install' },
  { id: 'configure', label: 'Configure' },
  { id: 'themes', label: 'Themes', level: 2 },
  { id: 'upgrade', label: 'Upgrade' },
]

// Uncontrolled: follows the window. offset is the height of a sticky header.
<TableOfContents items={items} offset={64} />

// Controlled: you hold the current section's id.
<TableOfContents items={items} value={section} onValueChange={setSection} offset={64} />

// A scroll container of its own: pass the element through state, not
// ref.current, so the contents re-render once it's attached.
const [article, setArticle] = useState<HTMLElement | null>(null)
<article ref={setArticle} tabIndex={0} aria-label="Release notes" style={{ height: 400, overflowY: 'auto' }}>…</article>
<TableOfContents items={items} root={article} />

/* Your stylesheet: land a linked section below the sticky header. */
h2, h3 { scroll-margin-top: 72px; }`,
  components: ['TableOfContents'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on the <nav>.' },
  ],
  notes: <>
    <p>An entry is <code>{'{ id, label, level? }'}</code>, where <code>id</code> is the id of the element it links to. The links are plain <code>&lt;a href="#id"&gt;</code> anchors in the tab order: Tab moves through them and Enter follows one. There are no arrow keys, since a table of contents is a list of links, not a composite widget. The navigation is named by <code>label</code> ("On this page" by default), which also shows as a small heading unless <code>hideLabel</code>.</p>
    <p>The current section is the last one whose top has passed the line: <code>offset</code> pixels from the top of the window or of <code>root</code>, plus a small margin. Before the first section it's the first one, and at the very bottom of the scroll range it's the last, since a short last section may never reach the line. The link has <code>aria-current="location"</code>, and a marker slides along the rail to it (it jumps under reduced motion).</p>
    <p>A click marks its section at once, and the browser does the scrolling; landing the section below a sticky header is the page's job, with <code>scroll-margin-top</code> or <code>scroll-padding-top</code>. Where those land a section lower than <code>offset</code>, that lower line counts, so a section you've just followed stays current. Scrolling, resizing and content that grows (a <code>ResizeObserver</code>) all measure again, at most once a frame.</p>
    <p>Pass <code>root</code> as an element, not <code>ref.current</code>: hold it in state with a callback ref. <code>null</code> means it isn't attached yet, and the contents wait for it rather than following the window. All the measuring runs in effects, so the contents render on the server with the first section current.</p>
  </>,
}

export default page
