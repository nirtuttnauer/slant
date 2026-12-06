import { useEffect, useRef, useState } from 'react'
import { Badge, Breadcrumb, Button, PageHeader, Row, Segmented, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const widths = [{ value: 'wide', label: 'Wide' }, { value: 'narrow', label: 'Narrow' }] as const
const path = [
  { id: 'workspace', label: 'Moss' },
  { id: 'content', label: 'Content' },
  { id: 'entry', label: 'Launch notes' },
]

// An entry's header: the path with its save status above the title, the
// actions at the end, and badges under the description. Save walks the
// status from "Unsaved changes" through "Saving…" to "Saved"; Narrow puts the
// actions under the text.
function Demo() {
  const [width, setWidth] = useState<typeof widths[number]['value']>('wide')
  const [status, setStatus] = useState('Unsaved changes')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const save = () => {
    setStatus('Saving…')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus('Saved'), 800)
  }
  return <Stack gap={14}>
    <Row gap={10}><Text variant="label">width</Text><Segmented size="sm" options={widths} value={width} onValueChange={setWidth} label="Width" /></Row>
    <div style={{ maxInlineSize: width === 'narrow' ? 360 : undefined }}>
      <PageHeader level={2}
        breadcrumb={<Breadcrumb label="Entry path" items={path} status={status} />}
        eyebrow="Blog post · Draft" title="Launch notes for Moss 2.0"
        description="What changed in the editor, the delivery API and publishing, for the release post on the 4th."
        actions={<>
          <Button variant="secondary" onClick={() => setStatus('Unsaved changes')}>Edit</Button>
          <Button variant="primary" onClick={save}>Save</Button>
        </>}>
        <Row gap={6}><Badge>en-US</Badge><Badge tone="warning">Review requested</Badge></Row>
      </PageHeader>
    </div>
    <Text variant="hint">The breadcrumb's last segment is its status, a live region: Save changes it, and a screen reader hears “Saving…” then “Saved”.</Text>
  </Stack>
}

// PageHeader: the top of an app page.
const page: DocPage = {
  Demo,
  usage: `import { Breadcrumb, Button, PageHeader, Segmented } from '@tutn/slant'

// The page's own header: an h1 with an eyebrow, a description and actions.
<PageHeader eyebrow="Workspace at a glance" title="Overview"
  description="Live content and team activity in Moss."
  actions={<Button variant="primary">New entry</Button>} />

// With the path above it, and the save state as the breadcrumb's status.
// Keep status defined ('' while there's nothing to say) so the live region
// exists before its first message.
<PageHeader breadcrumb={<Breadcrumb items={path} status={saving ? 'Saving…' : saved ? 'Saved' : ''} />}
  title={entry.title} actions={<Button onClick={save}>Save</Button>} />

// Children go under the description: a view switch, filters, badges.
<PageHeader title="Content" description="Every entry in every type.">
  <Segmented options={views} value={view} onValueChange={setView} label="View" />
</PageHeader>

// A header inside a section or a pane takes a lower level, and a smaller title.
<PageHeader level={2} title="Delivery tokens" actions={<Button size="sm">Create token</Button>} />`,
  components: ['PageHeader'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root div. The root sets data-level.' },
  ],
  notes: <>
    <h3>Structure</h3>
    <p>The root is a <code>div.sl-page-header</code>, not a <code>&lt;header&gt;</code>: at the top level of a page a header element is a banner landmark, and the app's own top bar already is one. Inside it, the breadcrumb (<code>.sl-page-header-breadcrumb</code>) comes first, then a row with the text and the actions, then the children (<code>.sl-page-header-extra</code>). The text is an <code>&lt;hgroup&gt;</code>: the eyebrow as a paragraph, the title as the heading, and a text description as a paragraph. A description that isn't text, a Row of badges say, is a div right after the hgroup, in the same column, since an hgroup holds only paragraphs and its heading.</p>
    <h3>Heading level</h3>
    <p><code>level</code> picks the heading element, <code>h1</code> by default, and the title's size: 22px at level 1, 18px at level 2, 14px from level 3 down, steps of the type scale. Use one level-1 header per page, and lower levels for headers inside sections, panes and dialogs. The size is <code>--sl-page-header-title-size</code> on the root, so a page can set its own.</p>
    <h3>Narrow</h3>
    <p>The root is a container query. Narrower than 36rem, the actions leave the end of the title and wrap onto a line of their own under the text, from the inline start. The header measures itself, not the window, so it lays out the same in a split pane as on a phone. The title wraps (long words break), the description stops at about 70 characters a line, and the actions wrap among themselves.</p>
    <h3>Breadcrumb and status</h3>
    <p>Pass a <a href="/lab/slant/docs/breadcrumb">Breadcrumb</a> as <code>breadcrumb</code>; its <code>status</code> is the place for the page's state, “Saving…” and “Saved”, announced politely as it changes. Give the breadcrumb a <code>label</code> of its own when the page has another one.</p>
  </>,
  a11y: [
    'The title is a real heading, `h1` unless `level` says otherwise, so the page shows up in a screen reader\'s heading list. The eyebrow and description are paragraphs in the same `hgroup`, read before and after it, not part of its name.',
    'The root has no role. The breadcrumb brings its own named `nav`; the actions are ordinary buttons in the tab order, after the text in the DOM, so the reading order matches the screen in either direction and at any width.',
    'Name icon-only actions with `aria-label`, and keep one primary action per header.',
  ],
  related: ['breadcrumb', 'tabs', 'filter-bar', 'button'],
}

export default page
