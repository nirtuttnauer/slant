import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge, Breadcrumb, type BreadcrumbEntry, Button, PageHeader, Row, Segmented, Slant, Stack } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, fn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const path: BreadcrumbEntry[] = [
  { id: 'moss', label: 'Moss', href: '#moss' },
  { id: 'content', label: 'Content', href: '#content' },
  { id: 'overview', label: 'Overview' },
]

const meta = {
  title: 'Slant/Layout/PageHeader',
  component: PageHeader,
  tags: ['slant'],
  ...slantStory,
  args: {
    title: 'Overview',
    eyebrow: 'Workspace at a glance',
    description: 'Live content and team activity in Moss.',
  },
} satisfies Meta<typeof PageHeader>
export default meta
type Story = StoryObj<typeof meta>

const box = (element: Element | null) => (element as Element).getBoundingClientRect()
const parts = (element: Element | null) => Array.from((element as Element).children).map(child => `${child.tagName.toLowerCase()}.${child.className}`)
const header = (canvasElement: HTMLElement, index = 0) => canvasElement.querySelectorAll<HTMLElement>('.sl-page-header')[index]
const part = (root: HTMLElement, name: string) => root.querySelector<HTMLElement>(`.sl-page-header-${name}`) as HTMLElement

export const Playground: Story = {
  args: { actions: <Button variant="primary">New entry</Button> },
}

// A plain div, so no second banner landmark; then the breadcrumb, the row of
// text and actions, and the children. The text is an hgroup: the eyebrow and
// description paragraphs around the heading, which is named by the title alone.
export const Structure: Story = {
  render: args => <PageHeader {...args} breadcrumb={<Breadcrumb items={path} />}
    actions={<Button variant="primary">New entry</Button>}>
    <Row gap={6}><Badge>12 drafts</Badge></Row>
  </PageHeader>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = header(canvasElement)
    await expect(root.tagName).toBe('DIV')
    await expect(root).toHaveAttribute('data-level', '1')
    await expect(canvas.queryByRole('banner')).toBeNull()
    await expect(parts(root)).toEqual(['div.sl-page-header-breadcrumb', 'div.sl-page-header-row', 'div.sl-page-header-extra'])
    await expect(parts(part(root, 'row'))).toEqual(['hgroup.sl-page-header-text', 'div.sl-page-header-actions'])
    await expect(parts(part(root, 'text'))).toEqual(['p.sl-page-header-eyebrow', 'h1.sl-page-header-title', 'p.sl-page-header-description'])
    await expect(within(part(root, 'breadcrumb')).getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument()
    await expect(within(part(root, 'actions')).getByRole('button', { name: 'New entry' })).toBeInTheDocument()
    await expect(part(root, 'extra')).toHaveTextContent('12 drafts')
    const heading = canvas.getByRole('heading', { level: 1 })
    await expect(heading).toHaveAccessibleName('Overview')
    await expect(canvas.getAllByRole('heading')).toHaveLength(1)
    // The eyebrow in the label style, muted like the description; the title in the text colour.
    const eyebrow = getComputedStyle(part(root, 'eyebrow'))
    await expect(eyebrow.textTransform).toBe('uppercase')
    await expect(eyebrow.fontFamily).toMatch(/monospace$/)
    await expect(Number.parseFloat(eyebrow.letterSpacing)).toBeGreaterThan(0)
    await expect(eyebrow.color).toBe(getComputedStyle(part(root, 'description')).color)
    await expect(eyebrow.color).not.toBe(getComputedStyle(heading).color)
    // In reading order: breadcrumb, eyebrow, title, description, then the children.
    await expect(box(part(root, 'breadcrumb')).bottom).toBeLessThanOrEqual(box(part(root, 'eyebrow')).top)
    await expect(box(part(root, 'eyebrow')).bottom).toBeLessThanOrEqual(box(heading).top)
    await expect(box(heading).bottom).toBeLessThanOrEqual(box(part(root, 'description')).top)
    await expect(box(part(root, 'row')).bottom).toBeLessThanOrEqual(box(part(root, 'extra')).top)
  },
}

// level picks the heading element and the title's step on the type scale:
// 2xl at 1, xl at 2, lg from 3 down.
export const Levels: Story = {
  render: () => <Stack gap={16}>
    {([1, 2, 3, 4, 5, 6] as const).map(level => <PageHeader key={level} level={level} title={`Level ${level}`} />)}
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const token = (name: string) => getComputedStyle(header(canvasElement)).getPropertyValue(`--sl-font-size-${name}`).trim()
    const sizes = ['2xl', 'xl', 'lg', 'lg', 'lg', 'lg']
    for (const [index, size] of sizes.entries()) {
      const level = index + 1
      const root = header(canvasElement, index)
      const heading = canvas.getByRole('heading', { level })
      await expect(heading).toHaveAccessibleName(`Level ${level}`)
      await expect(heading.tagName).toBe(`H${level}`)
      await expect(root).toHaveAttribute('data-level', String(level))
      await expect(getComputedStyle(root).getPropertyValue('--sl-page-header-title-size').trim()).toBe(token(size))
      // This preview loads the TUTN site's stylesheet, whose own `h1` rule
      // is unlayered and so beats every Slant rule (as NotFound's stories
      // found); the variable above is what Slant sets at level 1.
      if (level > 1) await expect(getComputedStyle(heading).fontSize).toBe(token(size))
    }
    await expect(Number.parseFloat(token('2xl'))).toBeGreaterThan(Number.parseFloat(token('xl')))
  },
}

// Wide, the actions sit at the inline end beside the text; narrower than
// 36rem (the header's own width, a container query), they wrap under it,
// from the start.
const actions = <><Button variant="secondary">Export</Button><Button variant="primary">New entry</Button></>
export const Narrow: Story = {
  name: 'Actions wrap when narrow',
  render: args => <Stack gap={24}>
    <div style={{ inlineSize: 960 }}><PageHeader {...args} actions={actions} /></div>
    <div style={{ inlineSize: 400 }}><PageHeader {...args} actions={actions} /></div>
  </Stack>,
  play: async ({ canvasElement }) => {
    const wide = header(canvasElement, 0)
    await expect(Math.round(box(part(wide, 'actions')).right)).toBe(Math.round(box(wide).right))
    await expect(box(part(wide, 'actions')).left).toBeGreaterThanOrEqual(box(part(wide, 'text')).right)
    await expect(box(part(wide, 'actions')).top).toBeGreaterThanOrEqual(box(part(wide, 'text')).top)
    await expect(box(part(wide, 'actions')).bottom).toBeLessThanOrEqual(box(part(wide, 'text')).bottom)
    const narrow = header(canvasElement, 1)
    await expect(box(part(narrow, 'actions')).top).toBeGreaterThanOrEqual(box(part(narrow, 'text')).bottom)
    await expect(Math.round(box(part(narrow, 'actions')).left)).toBe(Math.round(box(narrow).left))
    await expect(Math.round(box(part(narrow, 'text')).width)).toBe(Math.round(box(narrow).width))
  },
}

const long = 'Every entry in every content type, with its locale, its status and who changed it last, across all the frontends and preview sites this workspace delivers to.'

// A long description wraps at about 70 characters, short of the text
// column; a title too long for the row wraps, breaking a long word, and
// neither pushes the actions out.
export const LongText: Story = {
  name: 'Long title and description',
  render: () => <Stack gap={24}>
    <div style={{ inlineSize: 960 }}><PageHeader title="Content" description={long} actions={actions} /></div>
    <div style={{ inlineSize: 720 }}>
      <PageHeader title={'Pneumonoultramicroscopicsilicovolcanoconiosis'.repeat(2)} actions={actions} />
    </div>
  </Stack>,
  play: async ({ canvasElement }) => {
    const wide = header(canvasElement, 0)
    const description = part(wide, 'description')
    await expect(box(description).width).toBeLessThan(box(part(wide, 'text')).width - 50)
    await expect(box(description).height).toBeGreaterThan(30)
    const root = header(canvasElement, 1)
    const title = part(root, 'title')
    await expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth)
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth)
    await expect(Math.round(box(part(root, 'actions')).right)).toBe(Math.round(box(root).right))
  },
}

// A description that isn't text can't be a paragraph in the hgroup: it's a
// div right after it, still under the title and beside the actions.
export const RichDescription: Story = {
  name: 'Description that isn\'t text',
  render: () => <PageHeader title="Content" actions={<Button>Import</Button>}
    description={<Row gap={6}><Badge>128 entries</Badge><Badge tone="success">All published</Badge></Row>} />,
  play: async ({ canvasElement }) => {
    const root = header(canvasElement)
    await expect(parts(part(root, 'row'))).toEqual(['hgroup.sl-page-header-text', 'div.sl-page-header-description', 'div.sl-page-header-actions'])
    await expect(parts(part(root, 'text'))).toEqual(['h1.sl-page-header-title'])
    const description = part(root, 'description')
    await expect(description).toHaveTextContent('128 entriesAll published')
    await expect(box(description).top).toBeGreaterThanOrEqual(box(part(root, 'title')).bottom)
    await expect(Math.round(box(description).left)).toBe(Math.round(box(part(root, 'title')).left))
    await expect(box(part(root, 'actions')).left).toBeGreaterThanOrEqual(box(description).right)
  },
}

// Slots left out, or given nothing (false, null, ''), render no wrapper.
export const Minimal: Story = {
  name: 'Only a title',
  render: () => <PageHeader title="Settings" eyebrow={false} description="" actions={null} breadcrumb={undefined}>{false}</PageHeader>,
  play: async ({ canvasElement }) => {
    const root = header(canvasElement)
    await expect(parts(root)).toEqual(['div.sl-page-header-row'])
    await expect(parts(part(root, 'row'))).toEqual(['hgroup.sl-page-header-text'])
    await expect(parts(part(root, 'text'))).toEqual(['h1.sl-page-header-title'])
  },
}

// The breadcrumb's status sits above the title and announces each change.
// Tab runs through the crumbs, then the actions, then the children; the
// actions and the children answer clicks.
function Entry({ onPublish }: { onPublish: () => void }) {
  const [status, setStatus] = useState('')
  const [view, setView] = useState('edit')
  return <PageHeader title="Launch notes" eyebrow="Blog post"
    breadcrumb={<Breadcrumb items={path} status={status} />}
    actions={<>
      <Button variant="secondary" onClick={() => setStatus('Saved')}>Save</Button>
      <Button variant="primary" onClick={onPublish}>Publish</Button>
    </>}>
    <Segmented size="sm" options={[{ value: 'edit', label: 'Edit' }, { value: 'preview', label: 'Preview' }]} value={view} onValueChange={setView} label="View" />
  </PageHeader>
}
const publish = fn()
export const WithBreadcrumb: Story = {
  name: 'Breadcrumb status, Tab order and pointer',
  render: () => <Entry onPublish={publish} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const status = canvas.getByRole('status')
    await expect(status.textContent).toBe('')
    canvas.getByRole('link', { name: 'Moss' }).focus()
    await press('{Tab}')
    await waitFor(() => expect(canvas.getByRole('link', { name: 'Content' })).toHaveFocus())
    await press('{Tab}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Save' })).toHaveFocus())
    await press('{Enter}')
    await waitFor(() => expect(status).toHaveTextContent('Saved'))
    await expect(canvas.getByRole('status')).toBe(status)
    await press('{Tab}')
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Publish' })).toHaveFocus())
    await press('{Tab}')
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'Edit' })).toHaveFocus())
    await realClick(canvas.getByRole('button', { name: 'Publish' }))
    await waitFor(() => expect(publish).toHaveBeenCalledTimes(1))
    await realClick(canvas.getByRole('radio', { name: 'Preview' }))
    await waitFor(() => expect(canvas.getByRole('radio', { name: 'Preview' })).toBeChecked())
  },
}

// Right to left, the actions sit at the left end; narrow, they start from the right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl">
    <Stack gap={24}>
      <div style={{ inlineSize: 960 }}><PageHeader {...args} actions={actions} /></div>
      <div style={{ inlineSize: 400 }}><PageHeader {...args} actions={actions} /></div>
    </Stack>
  </Slant>,
  play: async ({ canvasElement }) => {
    const wide = header(canvasElement, 0)
    await expect(Math.round(box(part(wide, 'actions')).left)).toBe(Math.round(box(wide).left))
    await expect(Math.round(box(part(wide, 'text')).right)).toBe(Math.round(box(wide).right))
    await expect(box(part(wide, 'actions')).right).toBeLessThanOrEqual(box(part(wide, 'text')).left)
    const narrow = header(canvasElement, 1)
    await expect(box(part(narrow, 'actions')).top).toBeGreaterThanOrEqual(box(part(narrow, 'text')).bottom)
    await expect(Math.round(box(part(narrow, 'actions')).right)).toBe(Math.round(box(narrow).right))
  },
}

// The ref reaches the root div, with className, style and other attributes.
const ref = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: () => <PageHeader ref={ref} title="Team" className="team-header" style={{ paddingBlock: 8 }} id="team" data-testid="team" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('team')
    await expect(ref.current).toBe(root)
    await expect(root).toHaveClass('sl-page-header', 'team-header')
    await expect(root).toHaveAttribute('id', 'team')
    await expect(root.style.paddingBlock).toBe('8px')
  },
}

export const DocsDemo = docsDemo('page-header')
