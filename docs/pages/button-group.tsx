import { useState } from 'react'
import { Button, ButtonGroup, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, CopyIcon, Input, Row, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const pages = 5

function Demo() {
  const [page, setPage] = useState(1)
  return <Stack gap={14}>
    <Row wrap>
      <ButtonGroup label="Draft actions">
        <Button>Discard</Button>
        <Button>Save draft</Button>
        <Button variant="primary">Publish</Button>
      </ButtonGroup>
      <ButtonGroup attached variant="primary" label="Merge">
        <Button>Merge</Button>
        <ButtonGroup.Separator />
        <Button icon aria-label="More merge options"><ChevronDownIcon size={14} /></Button>
      </ButtonGroup>
    </Row>
    <Row wrap>
      <ButtonGroup attached size="sm" label="Pages">
        <Button icon aria-label="Previous page" disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeftIcon size={14} /></Button>
        <ButtonGroup.Text>{page} of {pages}</ButtonGroup.Text>
        <Button icon aria-label="Next page" disabled={page === pages} onClick={() => setPage(page + 1)}><ChevronRightIcon size={14} /></Button>
      </ButtonGroup>
      <ButtonGroup attached size="sm" label="Share link">
        <ButtonGroup.Text>https://</ButtonGroup.Text>
        <Input size="sm" readOnly defaultValue="tutn.io/t/24" aria-label="Link" />
        <Button><CopyIcon size={14} />Copy</Button>
      </ButtonGroup>
    </Row>
    <Row align="start" wrap>
      <ButtonGroup attached orientation="vertical" size="sm" label="Sort">
        <Button>Newest</Button>
        <Button>Oldest</Button>
        <Button>Most active</Button>
      </ButtonGroup>
      <Text variant="hint">Spaced, or attached into one bar; a row or a column. The buttons take the group's size and variant unless they set their own, as Publish does.</Text>
    </Row>
  </Stack>
}

// Button group: related buttons, spaced or joined into one bar.
const page: DocPage = {
  Demo,
  usage: `import { Button, ButtonGroup, Input } from '@tutn/slant'

// Spaced: a set of related actions, named for assistive technology.
<ButtonGroup label="Draft actions">
  <Button>Discard</Button>
  <Button variant="primary">Publish</Button>
</ButtonGroup>

// Attached: one bar with shared borders. Size and variant reach every button,
// unless a button sets its own.
<ButtonGroup attached variant="primary" label="Merge">
  <Button>Merge</Button>
  <ButtonGroup.Separator />
  <Button icon aria-label="More merge options"><ChevronDownIcon /></Button>
</ButtonGroup>

// A text cell and an input join the bar too.
<ButtonGroup attached size="sm" label="Pages">
  <Button icon aria-label="Previous page"><ChevronLeftIcon /></Button>
  <ButtonGroup.Text>2 of 5</ButtonGroup.Text>
  <Button icon aria-label="Next page"><ChevronRightIcon /></Button>
</ButtonGroup>
<ButtonGroup attached label="Share link">
  <Input readOnly defaultValue="tutn.io/t/24" aria-label="Link" />
  <Button>Copy</Button>
</ButtonGroup>

// A column.
<ButtonGroup attached orientation="vertical" size="sm" label="Sort">…</ButtonGroup>`,
  components: ['ButtonGroup'],
  props: [
    { name: 'ButtonGroup.Separator', type: 'HTMLAttributes<HTMLDivElement>', description: 'A hairline between buttons (role="separator", aria-orientation across the group). In an attached bar it sits on the shared border, which matters between solid primary buttons.' },
    { name: 'ButtonGroup.Text size', type: '\'sm\' | \'md\' | \'lg\'', default: 'the group\'s size', description: 'A static, non-focusable cell drawn in a button\'s box, for a count ("1 of 5") or a unit; it takes the attached corners like a button.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on each part\'s own element: the role="group" div, the separator div and the text span.' },
  ],
  notes: <>
    <p>The group is a <code>role="group"</code> element named by <code>label</code>; give one whenever the buttons belong to a single task ("Text alignment", "Pages"), so a screen reader announces it on the way in. Every button keeps its own tab stop: for a set of options with one tab stop and arrow keys, use a <a href="/lab/slant/docs/toggle-group">ToggleGroup</a> instead, which is built on the same context.</p>
    <p>Inside a group, a <a href="/lab/slant/docs/button">Button</a>'s <code>size</code> and <code>variant</code> default to the group's, and in an attached group it renders <code>data-attached</code> with the group's orientation, which squares its inner corners and overlaps the borders it shares. An <a href="/lab/slant/docs/input">Input</a> does the same, so a field can sit between buttons. A hovered or focused member rises above its neighbours so its whole border and focus ring show.</p>
  </>,
}

export default page
