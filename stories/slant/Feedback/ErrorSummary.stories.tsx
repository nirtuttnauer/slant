import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, ErrorSummary, type ErrorSummaryItem, type ErrorSummaryProps, Field, Input, Slant, Stack, Switch, Textarea, TimeField } from '@tutn/slant'
import { createRef, useState, type FormEvent, type Ref as ReactRef } from 'react'
import { expect, spyOn, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const twoErrors: ErrorSummaryItem[] = [
  { field: 'story-title', message: 'Enter a title' },
  { field: 'story-slug', message: 'This slug is taken' },
]

const meta = {
  title: 'Slant/Feedback/ErrorSummary',
  component: ErrorSummary,
  tags: ['slant'],
  ...slantStory,
  args: { errors: twoErrors },
} satisfies Meta<typeof ErrorSummary>
export default meta
type Story = StoryObj<typeof meta>

// A form with the summary at its top and the two fields it points at.
function PostForm({ summaryRef, ...props }: ErrorSummaryProps & { summaryRef?: ReactRef<HTMLDivElement> }) {
  return <form noValidate onSubmit={event => event.preventDefault()}>
    <Stack gap={12}>
      <ErrorSummary ref={summaryRef} {...props} />
      <Field invalid>
        <Field.Label>Title</Field.Label>
        <Input id="story-title" />
        <Field.Error>Enter a title</Field.Error>
      </Field>
      <Field invalid>
        <Field.Label>Slug</Field.Label>
        <Input id="story-slug" mono defaultValue="hello-world" />
        <Field.Error>This slug is taken</Field.Error>
      </Field>
    </Stack>
  </form>
}

const summaryIn = (canvasElement: HTMLElement, name: string | RegExp = 'There are 2 problems') =>
  within(canvasElement).getByRole('group', { name })
const active = () => document.activeElement

// A group named by its heading, holding an alert with a heading and a list of
// links; it takes focus on appearing, and is no Tab stop of its own.
export const Playground: Story = {
  render: args => <PostForm {...args} />,
  play: async ({ canvasElement }) => {
    const root = summaryIn(canvasElement)
    await expect(root).toHaveClass('sl-error-summary')
    await expect(root).toHaveAttribute('tabindex', '-1')
    await waitFor(() => expect(active()).toBe(root))
    const alert = within(root).getByRole('alert')
    await expect(within(alert).getByRole('heading', { level: 2, name: 'There are 2 problems' })).toHaveAttribute('id', root.getAttribute('aria-labelledby'))
    const links = within(alert).getAllByRole('link')
    await expect(links.map(link => link.textContent)).toEqual(['Enter a title', 'This slug is taken'])
    await expect(links[0]).toHaveAttribute('href', '#story-title')
    await expect(links[1]).toHaveAttribute('href', '#story-slug')
    await expect(root.querySelector('.sl-error-summary-list')?.tagName).toBe('UL')
  },
}

// One error: the default title is singular.
export const OneError: Story = {
  args: { errors: [{ field: 'story-title', message: 'Enter a title' }] },
  render: args => <PostForm {...args} />,
  play: async ({ canvasElement }) => {
    const root = summaryIn(canvasElement, 'There is a problem')
    await expect(within(root).getByRole('heading', { level: 2 })).toHaveTextContent('There is a problem')
  },
}

// A click on a link: no jump to the hash; the field's Field scrolls to the
// centre, smoothly, and the field takes focus without scrolling again.
export const FollowByClick: Story = {
  render: args => <PostForm {...args} />,
  play: async ({ canvasElement }) => {
    const root = summaryIn(canvasElement)
    const input = canvasElement.querySelector<HTMLInputElement>('#story-slug')
    const field = input?.closest<HTMLElement>('.sl-field')
    if (!input || !field) throw new Error('The slug field is missing.')
    const scroll = spyOn(field, 'scrollIntoView')
    const focus = spyOn(input, 'focus')
    const hash = window.location.hash
    try {
      await realClick(within(root).getByRole('link', { name: 'This slug is taken' }))
      await waitFor(() => expect(active()).toBe(input))
      await expect(scroll).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' })
      await expect(focus).toHaveBeenCalledWith({ preventScroll: true })
      await expect(window.location.hash).toBe(hash)
    } finally {
      scroll.mockRestore()
      focus.mockRestore()
    }
  },
}

// From the focused summary, Tab walks the links in order and Enter follows one.
export const FollowByKeyboard: Story = {
  render: args => <PostForm {...args} />,
  play: async ({ canvasElement }) => {
    const root = summaryIn(canvasElement)
    const [first, second] = within(root).getAllByRole('link')
    await waitFor(() => expect(active()).toBe(root))
    await press('{Tab}')
    await waitFor(() => expect(active()).toBe(first))
    await press('{Tab}')
    await waitFor(() => expect(active()).toBe(second))
    await press('{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(active()).toBe(first))
    await press('{Enter}')
    await waitFor(() => expect(active()).toBe(canvasElement.querySelector('#story-title')))
  },
}

// Under reduced motion the scroll is instant. matchMedia answers the motion
// query as the test needs, read at the moment the link is followed.
export const ReducedMotion: Story = {
  render: args => <PostForm {...args} />,
  play: async ({ canvasElement }) => {
    const root = summaryIn(canvasElement)
    const field = canvasElement.querySelector('#story-title')?.closest<HTMLElement>('.sl-field')
    if (!field) throw new Error('The title field is missing.')
    const scroll = spyOn(field, 'scrollIntoView')
    const realMatchMedia = window.matchMedia.bind(window)
    const matchMedia = spyOn(window, 'matchMedia').mockImplementation(query => query.includes('prefers-reduced-motion')
      ? { matches: true, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false }
      : realMatchMedia(query))
    try {
      await realClick(within(root).getByRole('link', { name: 'Enter a title' }))
      await waitFor(() => expect(active()).toBe(canvasElement.querySelector('#story-title')))
      await expect(scroll).toHaveBeenCalledWith({ block: 'center', behavior: 'auto' })
    } finally {
      matchMedia.mockRestore()
      scroll.mockRestore()
    }
  },
}

// A field given by name: the control carrying it in the summary's own form
// wins over one with the same name in another form. A name only a hidden
// input carries (a Switch that is on) leads to the visible control beside it.
export const FollowByName: Story = {
  args: { errors: [{ field: 'summary', message: 'Write a summary' }, { field: 'notify', message: 'Turn off notifications first' }] },
  render: args => <Stack gap={16}>
    <form aria-label="Other form" onSubmit={event => event.preventDefault()}>
      <Field><Field.Label>Other summary</Field.Label><Textarea name="summary" /></Field>
    </form>
    <form aria-label="Post form" noValidate onSubmit={event => event.preventDefault()}>
      <Stack gap={12}>
        <ErrorSummary {...args} />
        <Field invalid><Field.Label>Summary</Field.Label><Textarea name="summary" /></Field>
        <Field orientation="horizontal"><Field.Label>Notify subscribers</Field.Label><Switch name="notify" defaultChecked /></Field>
      </Stack>
    </form>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const root = summaryIn(canvasElement)
    const post = within(canvas.getByRole('form', { name: 'Post form' }))
    await realClick(within(root).getByRole('link', { name: 'Write a summary' }))
    await waitFor(() => expect(active()).toBe(post.getByRole('textbox', { name: 'Summary' })))
    await realClick(within(root).getByRole('link', { name: 'Turn off notifications first' }))
    await waitFor(() => expect(active()).toBe(post.getByRole('switch', { name: 'Notify subscribers' })))
  },
}

// A target that takes no focus itself (a TimeField's group) gets its first
// Tab stop focused: the hour.
export const GroupTarget: Story = {
  args: { errors: [{ field: 'story-start', message: 'Choose a start time' }] },
  render: args => <form noValidate>
    <Stack gap={12}>
      <ErrorSummary {...args} />
      <Field invalid><Field.Label>Starts at</Field.Label><TimeField id="story-start" /><Field.Error>Choose a start time</Field.Error></Field>
    </Stack>
  </form>,
  play: async ({ canvasElement }) => {
    const root = summaryIn(canvasElement, 'There is a problem')
    await realClick(within(root).getByRole('link', { name: 'Choose a start time' }))
    const group = canvasElement.querySelector('#story-start')
    await waitFor(() => expect(active()?.getAttribute('role')).toBe('spinbutton'))
    await expect(group?.contains(active())).toBe(true)
    await expect(active()).toBe(group?.querySelector('[role="spinbutton"]'))
  },
}

// A link whose field has gone does nothing harmful: no jump, focus stays on the link.
export const MissingTarget: Story = {
  args: { errors: [{ field: 'story-removed', message: 'Add a cover image' }] },
  render: args => <PostForm {...args} />,
  play: async ({ canvasElement }) => {
    const link = within(summaryIn(canvasElement, 'There is a problem')).getByRole('link', { name: 'Add a cover image' })
    const hash = window.location.hash
    await realClick(link)
    await press('{Enter}')
    await expect(active()).toBe(link)
    await expect(window.location.hash).toBe(hash)
  },
}

// Publish checks the form. The summary appears and takes focus; after
// following a link, a second failed Publish lands on the summary again,
// because submitCount changed.
function Publishing() {
  const [errors, setErrors] = useState<ErrorSummaryItem[]>([])
  const [submits, setSubmits] = useState(0)
  const publish = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const title = new FormData(event.currentTarget).get('title')
    setErrors(title ? [] : [{ field: 'publish-title', message: 'Enter a title' }])
    setSubmits(count => count + 1)
  }
  return <form noValidate onSubmit={publish}>
    <Stack gap={12}>
      <ErrorSummary errors={errors} submitCount={submits} />
      <Field invalid={errors.length > 0}>
        <Field.Label>Title</Field.Label>
        <Input id="publish-title" name="title" />
        <Field.Error>Enter a title</Field.Error>
      </Field>
      <div><Button type="submit" variant="primary">Publish</Button></div>
    </Stack>
  </form>
}

export const SubmitCount: Story = {
  render: () => <Publishing />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvasElement.querySelector('.sl-error-summary')).toBeNull()
    const publish = canvas.getByRole('button', { name: 'Publish' })
    await realClick(publish)
    const root = await waitFor(() => summaryIn(canvasElement, 'There is a problem'))
    await waitFor(() => expect(active()).toBe(root))
    await realClick(within(root).getByRole('link', { name: 'Enter a title' }))
    await waitFor(() => expect(active()).toBe(canvas.getByRole('textbox', { name: 'Title' })))
    await realClick(publish)
    await waitFor(() => expect(active()).toBe(root))
    // Fixed: the summary goes, and focus stays where the reader put it.
    await realClick(canvas.getByRole('textbox', { name: 'Title' }))
    await press('Hello')
    await realClick(publish)
    await waitFor(() => expect(canvasElement.querySelector('.sl-error-summary')).toBeNull())
    await expect(active()).toBe(publish)
  },
}

// autoFocus off: a summary that mounts with errors (from the server, say)
// leaves focus alone, but a change of submitCount still moves focus to it.
function ServerErrors() {
  const [submits, setSubmits] = useState(0)
  return <Stack gap={12}>
    <PostForm errors={twoErrors} autoFocus={false} submitCount={submits} />
    <div><Button variant="primary" onClick={() => setSubmits(count => count + 1)}>Publish</Button></div>
  </Stack>
}

export const AutoFocusOff: Story = {
  render: () => <ServerErrors />,
  play: async ({ canvasElement }) => {
    const root = summaryIn(canvasElement)
    await new Promise(resolve => setTimeout(resolve, 100))
    await expect(active()).not.toBe(root)
    await realClick(within(canvasElement).getByRole('button', { name: 'Publish' }))
    await waitFor(() => expect(active()).toBe(root))
  },
}

// Nothing while there are no errors: no element, and the ref stays empty.
const emptyRef = createRef<HTMLDivElement>()
export const Empty: Story = {
  args: { errors: [] },
  render: args => <PostForm {...args} summaryRef={emptyRef} />,
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.sl-error-summary')).toBeNull()
    await expect(emptyRef.current).toBeNull()
    await expect(within(canvasElement).queryByRole('alert')).toBeNull()
  },
}

// Your own heading, at another level, and a line under it.
export const TitleAndDescription: Story = {
  args: { title: 'The post wasn’t published', description: 'Fix these and publish again.', headingLevel: 3 },
  render: args => <PostForm {...args} />,
  play: async ({ canvasElement }) => {
    const root = summaryIn(canvasElement, 'The post wasn’t published')
    await expect(within(root).getByRole('heading', { level: 3 })).toHaveTextContent('The post wasn’t published')
    await expect(root.querySelector('.sl-error-summary-description')).toHaveTextContent('Fix these and publish again.')
  },
}

// The ref, className, style and other attributes reach the root.
const summaryRef = createRef<HTMLDivElement>()
export const Ref: Story = {
  render: args => <PostForm {...args} summaryRef={summaryRef} className="post-errors" style={{ maxWidth: 480 }} data-testid="summary" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('summary')
    await expect(summaryRef.current).toBe(root)
    await expect(root).toHaveClass('sl-error-summary', 'post-errors')
    await expect(root.style.maxWidth).toBe('480px')
    await expect(root).toBe(summaryIn(canvasElement))
  },
}

// Under RTL the list lines up with the heading's text on the right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><PostForm {...args} /></Slant>,
  play: async ({ canvasElement }) => {
    const list = summaryIn(canvasElement).querySelector<HTMLElement>('.sl-error-summary-list')
    if (!list) throw new Error('The list is missing.')
    const style = getComputedStyle(list)
    await expect(Number.parseFloat(style.paddingRight)).toBeGreaterThan(0)
    await expect(Number.parseFloat(style.paddingLeft)).toBe(0)
    const title = summaryIn(canvasElement).querySelector('.sl-error-summary-title')?.getBoundingClientRect()
    const link = within(list).getAllByRole('link')[0].getBoundingClientRect()
    if (!title) throw new Error('The title is missing.')
    await expect(Math.abs(link.right - title.right)).toBeLessThanOrEqual(1)
  },
}

export const DocsDemo = docsDemo('error-summary')
