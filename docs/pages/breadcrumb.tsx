import { useEffect, useRef, useState } from 'react'
import { Breadcrumb, Button, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const folders = [
  { id: 'home', label: 'Home' },
  { id: 'projects', label: 'Projects' },
  { id: 'tutn', label: 'TUTN' },
  { id: 'design', label: 'Design system' },
  { id: 'slant', label: 'Slant' },
  { id: 'navigation', label: 'Navigation components' },
]

const entry = [{ id: 'content', label: 'Content' }, { id: 'blog', label: 'Blog' }, { id: 'launch', label: 'Launch notes' }]

function Demo() {
  const [depth, setDepth] = useState(folders.length)
  const [status, setStatus] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const save = () => {
    setStatus('Saving…')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus('Saved'), 800)
  }
  return <Stack gap={14}>
    <Breadcrumb label="Folder" items={folders.slice(0, depth)} maxItems={4}
      onSelect={id => setDepth(folders.findIndex(folder => folder.id === id) + 1)} />
    <Text variant="hint">Buttons, one per folder: pick one to go up to it, or open the collapsed middle with the “…” button.</Text>
    <Breadcrumb>
      <Breadcrumb.Item href="/lab/slant/docs">Slant</Breadcrumb.Item>
      <Breadcrumb.Item href="/lab/slant/docs/tabs">Navigation</Breadcrumb.Item>
      <Breadcrumb.Item current>Breadcrumb</Breadcrumb.Item>
    </Breadcrumb>
    <Text variant="hint">Links, composed from Breadcrumb.Item. The last one is the page you are on.</Text>
    <Row gap={10}>
      <Breadcrumb label="Entry" items={entry} status={status} />
      <Button size="sm" onClick={save}>Save</Button>
    </Row>
    <Text variant="hint">A status after the last crumb: Save changes it, and a screen reader hears “Saving…” then “Saved”.</Text>
  </Stack>
}

// Breadcrumb: the path to the current page or folder.
const page: DocPage = {
  Demo,
  usage: `import { Badge, Breadcrumb } from '@tutn/slant'
import { Link } from 'react-router-dom'

// Links: an entry with href. The last entry is the current page, as plain text.
<Breadcrumb items={[
  { id: 'docs', label: 'Docs', href: '/docs' },
  { id: 'navigation', label: 'Navigation', href: '/docs/navigation' },
  { id: 'breadcrumb', label: 'Breadcrumb' },
]} />

// Buttons: entries without href call onSelect(id). A long path keeps the first
// crumb and the last three, with a "…" button that reveals the rest.
<Breadcrumb label="Folder" items={path} onSelect={openFolder} maxItems={4} />

// Rich crumbs: the compound form; asChild renders a router's Link as the crumb.
<Breadcrumb>
  <Breadcrumb.Item asChild><Link to="/projects">Projects</Link></Breadcrumb.Item>
  <Breadcrumb.Item href="/projects/tutn">TUTN</Breadcrumb.Item>
  <Breadcrumb.Item current>Settings</Breadcrumb.Item>
</Breadcrumb>

// A status after the last crumb, announced as it changes. Keep it defined,
// '' while there's nothing to say, so the live region is there first.
<Breadcrumb items={path} status={saving ? 'Saving…' : saved ? 'Saved' : ''} />
<Breadcrumb status={<Badge tone="success">Published</Badge>}>…</Breadcrumb>`,
  components: ['Breadcrumb'],
  props: [
    { name: 'Breadcrumb.Item href', type: 'string', description: 'Makes the crumb a link to this URL.' },
    { name: 'Breadcrumb.Item current', type: 'boolean', description: 'Marks the current page (aria-current="page"). Without href the crumb is plain text.' },
    { name: 'Breadcrumb.Item asChild', type: 'boolean', description: 'Renders the single child (a router\'s Link, a button) as the crumb, with the crumb\'s class and aria-current merged onto it.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on the <nav>; on Breadcrumb.Item, on its <li>.' },
  ],
  notes: <>
    <p>An entry is <code>{'{ id, label, href?, textValue? }'}</code>. With <code>href</code> it renders a link; without, a button that calls <code>onSelect(id)</code>, which is how a file browser moves between folders. The last entry is the current one: plain text with <code>aria-current="page"</code>. Breadcrumb is a <code>&lt;nav&gt;</code> landmark named <code>label</code> (“Breadcrumb” by default), so give a second one on the same page a different name.</p>
    <p>There are no arrow keys: every crumb is a link or a button in the tab order. The “…” button, named “Show 2 more”, reveals every crumb and moves focus to the first one it revealed. A new path collapses again. <code>maxItems</code> applies to <code>items</code> only.</p>
    <p>The separators are drawn by the stylesheet, so they are never focused or read, and they lean the other way under right-to-left text. Long labels truncate with an ellipsis (a string label, or <code>textValue</code>, becomes the tooltip); the current crumb keeps its full text and wraps instead. When a crumb’s button removes itself from the path, move focus somewhere useful, such as the folder’s contents.</p>
    <p><code>status</code> adds a segment after the last crumb for the state of the page, such as “Saving…”, “Saved” or a Badge, in both the <code>items</code> and the compound form. It is a <code>span.sl-breadcrumb-status</code> inside the nav, after the list rather than in it, since it isn't a step on the path. It has <code>role="status"</code>, a polite live region, so a screen reader announces each change without moving focus. A live region only speaks about changes made after it exists, so the span renders whenever <code>status</code> isn't <code>undefined</code>: keep the prop defined, an empty string while there's nothing to say, and an empty status draws no slash. It sits behind the same drawn slash as a crumb, muted, and is never cut off with an ellipsis: in a narrow nav it wraps onto a line of its own. Keep it short, and don't put controls in it.</p>
  </>,
}

export default page
