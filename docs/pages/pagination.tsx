import { useState } from 'react'
import { Pagination, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const perPage = 10, total = 196, pages = Math.ceil(total / perPage)

function Demo() {
  const [page, setPage] = useState(4)
  const first = (page - 1) * perPage + 1, last = Math.min(page * perPage, total)
  return <Stack gap={14}>
    <Pagination label="Search results" count={pages} value={page} onValueChange={setPage} />
    <Text variant="hint">Results {first}–{last} of {total}. The ellipses stand for the pages between, and the row keeps its length as the page moves.</Text>
    <Pagination label="Search results, compact" variant="compact" size="sm" count={pages} value={page} onValueChange={setPage} />
    <Text variant="hint">The compact form, small, sharing the same page.</Text>
  </Stack>
}

// Pagination: page links or buttons with previous and next.
const page: DocPage = {
  Demo,
  usage: `import { Pagination } from '@tutn/slant'

// Uncontrolled: starts at defaultValue (page 1 when omitted). Pages are 1-based.
<Pagination count={20} defaultValue={3} onValueChange={load} />
// Controlled: you hold the page.
<Pagination count={20} value={page} onValueChange={setPage} />

// Links: real URLs that work without JavaScript, and still report the page.
<Pagination count={20} value={page} onValueChange={setPage} href={n => \`?page=\${n}\`} />

// More pages around the current one and at the ends; or the compact form.
<Pagination count={50} value={page} onValueChange={setPage} siblings={2} boundaries={2} />
<Pagination count={50} value={page} onValueChange={setPage} variant="compact" size="sm" />`,
  components: ['Pagination'],
  props: [
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on the <nav>.' },
  ],
  notes: <>
    <p>A <code>&lt;nav&gt;</code> landmark named <code>label</code> (“Pagination” by default) around a list: previous, the pages, next. Every page control is named “Page 4” and shows the number; the current one has <code>aria-current="page"</code>. Previous and next are disabled at the ends: <code>disabled</code> on a button, <code>aria-disabled</code> (and no <code>href</code>) on a link. When one of them disables itself under the keyboard, focus moves to the current page.</p>
    <p>There are no arrow keys: Tab walks the controls and Enter or Space activates one. Past <code>2 × boundaries + 2 × siblings + 3</code> pages, the row shows the first and last <code>boundaries</code> pages, the current one with <code>siblings</code> either side, and an ellipsis for each gap. The number of slots stays the same wherever the current page is, so nothing jumps under the pointer; the ellipses are hidden from screen readers. <code>value</code> is clamped to 1…<code>count</code>, and a <code>count</code> of 0 or 1 leaves both arrows disabled.</p>
    <p>With <code>href</code>, a plain click also calls <code>onValueChange</code>, while a modified click (a new tab, say) leaves the page alone. The compact form reads “Page 3 of 10” between the arrows and announces the change politely. The chevrons mirror under right-to-left text.</p>
  </>,
}

export default page
