import { createRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Field, MarkdownEditor, Row, Slant, Stack, type MarkdownEditorProps } from '@tutn/slant'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

// ⌘ on Apple platforms, Ctrl elsewhere, as the editor reads Mod.
const mod = () => (/Mac|iPhone|iPad|iPod/.test(navigator.platform) ? 'Meta' : 'Control')
const chord = (key: string) => `{${mod()}>}${key}{/${mod()}}`

// The preview in these stories is plain JSX: the text in a paragraph, its
// lines kept, so a play function can read exactly what it was handed.
const plainPreview = (text: string) => <p className="story-preview" style={{ margin: 0, whiteSpace: 'pre-line' }}>{text}</p>

// One editor's parts. The textarea is read from the DOM: in preview it's hidden,
// and getByRole skips hidden elements.
function editor(root: HTMLElement) {
  const canvas = within(root)
  return {
    canvas,
    field: root.querySelector('textarea') as HTMLTextAreaElement,
    frame: root.querySelector('.sl-markdown-editor') as HTMLElement,
    toolbar: () => canvas.getByRole('toolbar', { name: 'Formatting' }),
    tool: (name: string) => canvas.getByRole<HTMLButtonElement>('button', { name }),
    tools: () => canvas.queryAllByRole<HTMLButtonElement>('button').filter(button => button.classList.contains('sl-markdown-tool')),
    mode: (name: 'Write' | 'Preview') => canvas.getByRole<HTMLButtonElement>('radio', { name }),
  }
}

// Selects the first `text` in the field, as a reader dragging over it would.
function selectText(field: HTMLTextAreaElement, text: string) {
  const start = field.value.indexOf(text)
  if (start < 0) throw new Error(`"${text}" is not in the field.`)
  field.focus()
  field.setSelectionRange(start, start + text.length)
}
function caretAt(field: HTMLTextAreaElement, index: number) {
  field.focus()
  field.setSelectionRange(index, index)
}
const selected = (field: HTMLTextAreaElement) => field.value.slice(field.selectionStart, field.selectionEnd)
const caret = (field: HTMLTextAreaElement) => [field.selectionStart, field.selectionEnd]
const tabStops = (buttons: HTMLElement[]) => buttons.filter(button => button.tabIndex === 0)

const meta = {
  title: 'Slant/Content/MarkdownEditor',
  component: MarkdownEditor,
  tags: ['slant'],
  ...slantStory,
  args: { label: 'Comment' },
  render: args => <div style={{ maxWidth: 560 }}><MarkdownEditor {...args} /></div>,
} satisfies Meta<typeof MarkdownEditor>
export default meta
type Story = StoryObj<typeof meta>

// The frame, a "Formatting" toolbar that controls the textarea, the tools in
// three sets with hairlines between, and six rows of field.
export const Playground: Story = {
  args: { defaultValue: 'Hello **world**', renderPreview: plainPreview },
  play: async ({ canvasElement }) => {
    const { field, frame, toolbar, tools, mode } = editor(canvasElement)
    await expect(field).toHaveAccessibleName('Comment')
    await expect(field).toHaveClass('sl-textarea', 'sl-markdown-editor-field')
    await expect(field).toHaveAttribute('rows', '6')
    await expect(toolbar()).toHaveAttribute('aria-controls', field.id)
    await expect(tools().map(tool => tool.getAttribute('aria-label')))
      .toEqual(['Bold', 'Italic', 'Link', 'Code', 'Bulleted list', 'Numbered list', 'Quote'])
    await expect(toolbar().querySelectorAll('.sl-markdown-toolbar-separator')).toHaveLength(1)
    await expect(tabStops(tools())).toEqual([tools()[0]])
    await expect(mode('Write')).toHaveAttribute('aria-checked', 'true')
    await expect(frame).toHaveAttribute('data-mode', 'write')
    await expect(frame).toHaveAttribute('data-size', 'md')
  },
}

// Bold, italic and code: marks around the selection with the text still
// selected, and off again on a second press. With no selection, the marks at
// the caret with the caret between them, and a second press takes them away.
export const InlineTools: Story = {
  name: 'Bold, italic and code',
  args: { defaultValue: 'Hello world!' },
  play: async ({ canvasElement }) => {
    const { field, tool } = editor(canvasElement)
    for (const [name, mark] of [['Bold', '**'], ['Italic', '_'], ['Code', '`']] as const) {
      selectText(field, 'world')
      await realClick(tool(name))
      await waitFor(() => expect(field).toHaveValue(`Hello ${mark}world${mark}!`))
      await expect(field).toHaveFocus()
      await expect(selected(field)).toBe('world')
      await realClick(tool(name))
      await waitFor(() => expect(field).toHaveValue('Hello world!'))
      await expect(selected(field)).toBe('world')

      caretAt(field, 6)
      await realClick(tool(name))
      await waitFor(() => expect(field).toHaveValue(`Hello ${mark}${mark}world!`))
      await expect(caret(field)).toEqual([6 + mark.length, 6 + mark.length])
      await realClick(tool(name))
      await waitFor(() => expect(field).toHaveValue('Hello world!'))
      await expect(caret(field)).toEqual([6, 6])
    }

    // Spaces at the selection's ends stay outside the marks.
    selectText(field, ' world')
    await realClick(tool('Bold'))
    await waitFor(() => expect(field).toHaveValue('Hello **world**!'))
    await expect(selected(field)).toBe('world')
    // Italic inside bold is its own mark, and comes off without touching the bold.
    await realClick(tool('Italic'))
    await waitFor(() => expect(field).toHaveValue('Hello **_world_**!'))
    await realClick(tool('Italic'))
    await waitFor(() => expect(field).toHaveValue('Hello **world**!'))
    // A selection that holds its marks unwraps too.
    selectText(field, '**world**')
    await realClick(tool('Bold'))
    await waitFor(() => expect(field).toHaveValue('Hello world!'))
    await expect(selected(field)).toBe('world')
    // Code around text with a backtick in it takes a longer run of them.
    field.focus()
    field.select()
    await userEvent.keyboard('a`b')
    field.select()
    await realClick(tool('Code'))
    await waitFor(() => expect(field).toHaveValue('``a`b``'))
    await expect(selected(field)).toBe('a`b')
  },
}

// Link: `[selection]()` with the caret in the parentheses for the URL; the
// link's text selected again turns it back into text. A selected URL becomes
// the target with the caret in the brackets, and a whole link selected unwraps.
// With nothing selected, `[]()` with the caret in the brackets.
export const Link: Story = {
  args: { defaultValue: 'Read the docs at https://x.dev' },
  play: async ({ canvasElement }) => {
    const { field, tool } = editor(canvasElement)
    selectText(field, 'docs')
    await realClick(tool('Link'))
    await waitFor(() => expect(field).toHaveValue('Read the [docs]() at https://x.dev'))
    await expect(caret(field)).toEqual([16, 16])
    await press('/guide')
    await waitFor(() => expect(field).toHaveValue('Read the [docs](/guide) at https://x.dev'))

    selectText(field, 'docs')
    await realClick(tool('Link'))
    await waitFor(() => expect(field).toHaveValue('Read the docs at https://x.dev'))
    await expect(selected(field)).toBe('docs')

    selectText(field, 'https://x.dev')
    await realClick(tool('Link'))
    await waitFor(() => expect(field).toHaveValue('Read the docs at [](https://x.dev)'))
    await expect(caret(field)).toEqual([18, 18])
    await press('site')
    await waitFor(() => expect(field).toHaveValue('Read the docs at [site](https://x.dev)'))

    selectText(field, '[site](https://x.dev)')
    await realClick(tool('Link'))
    await waitFor(() => expect(field).toHaveValue('Read the docs at site'))
    await expect(selected(field)).toBe('site')

    caretAt(field, field.value.length)
    await realClick(tool('Link'))
    await waitFor(() => expect(field).toHaveValue('Read the docs at site[]()'))
    await expect(caret(field)).toEqual([22, 22])
  },
}

// Code over several lines fences the whole lines, the code still selected; a
// second press, or the fences selected with it, takes the fences off.
export const FencedCode: Story = {
  name: 'Fenced code',
  args: { defaultValue: 'Run it:\nnpm i\nnpm test\nDone.' },
  play: async ({ canvasElement }) => {
    const { field, tool } = editor(canvasElement)
    selectText(field, 'npm i\nnpm test')
    await realClick(tool('Code'))
    await waitFor(() => expect(field).toHaveValue('Run it:\n```\nnpm i\nnpm test\n```\nDone.'))
    await expect(selected(field)).toBe('npm i\nnpm test')
    await realClick(tool('Code'))
    await waitFor(() => expect(field).toHaveValue('Run it:\nnpm i\nnpm test\nDone.'))
    await expect(selected(field)).toBe('npm i\nnpm test')

    // Part of each line is enough: the fence takes the whole lines.
    selectText(field, 'i\nnpm')
    await realClick(tool('Code'))
    await waitFor(() => expect(field).toHaveValue('Run it:\n```\nnpm i\nnpm test\n```\nDone.'))
    selectText(field, '```\nnpm i\nnpm test\n```')
    await realClick(tool('Code'))
    await waitFor(() => expect(field).toHaveValue('Run it:\nnpm i\nnpm test\nDone.'))
  },
}

// Bullets, numbers and quotes go on every selected line and come off when
// every line has them. Blank lines stay blank in a list and become `>` in a
// quote; numbers count the items; a bullet replaces a number. With a caret,
// only its line, and the caret keeps its place in the text.
export const LinePrefixes: Story = {
  name: 'Line prefixes',
  args: { defaultValue: 'one\ntwo\n\nthree' },
  play: async ({ canvasElement }) => {
    const { field, tool } = editor(canvasElement)
    const all = () => { field.focus(); field.select() }
    all()
    await realClick(tool('Bulleted list'))
    await waitFor(() => expect(field).toHaveValue('- one\n- two\n\n- three'))
    await expect(selected(field)).toBe('- one\n- two\n\n- three')
    await realClick(tool('Bulleted list'))
    await waitFor(() => expect(field).toHaveValue('one\ntwo\n\nthree'))

    await realClick(tool('Numbered list'))
    await waitFor(() => expect(field).toHaveValue('1. one\n2. two\n\n3. three'))
    await realClick(tool('Bulleted list'))
    await waitFor(() => expect(field).toHaveValue('- one\n- two\n\n- three'))
    await realClick(tool('Bulleted list'))
    await waitFor(() => expect(field).toHaveValue('one\ntwo\n\nthree'))

    await realClick(tool('Quote'))
    await waitFor(() => expect(field).toHaveValue('> one\n> two\n>\n> three'))
    await realClick(tool('Quote'))
    await waitFor(() => expect(field).toHaveValue('one\ntwo\n\nthree'))

    // A caret in "t|wo": only that line, the caret after the same letter.
    caretAt(field, 5)
    await realClick(tool('Bulleted list'))
    await waitFor(() => expect(field).toHaveValue('one\n- two\n\nthree'))
    await expect(caret(field)).toEqual([7, 7])
    // A selection across two lines numbers both, the bullet replaced.
    selectText(field, 'ne\n- t')
    await realClick(tool('Numbered list'))
    await waitFor(() => expect(field).toHaveValue('1. one\n2. two\n\nthree'))
    // A caret on an empty line starts a quote there.
    caretAt(field, field.value.length)
    await userEvent.keyboard('{Enter}')
    await realClick(tool('Quote'))
    await waitFor(() => expect(field).toHaveValue('1. one\n2. two\n\nthree\n> '))
    await expect(caret(field)).toEqual([field.value.length, field.value.length])
  },
}

// ⌘B, ⌘I and ⌘K (Ctrl elsewhere) in the field do what Bold, Italic and Link
// do, and only those presses are kept from the browser.
export const Shortcuts: Story = {
  args: { defaultValue: 'Ship it' },
  play: async ({ canvasElement }) => {
    const { field, tool } = editor(canvasElement)
    await waitFor(() => expect(tool('Bold')).toHaveAttribute('aria-keyshortcuts', `${mod()}+B`))
    await expect(tool('Italic')).toHaveAttribute('aria-keyshortcuts', `${mod()}+I`)
    await expect(tool('Link')).toHaveAttribute('aria-keyshortcuts', `${mod()}+K`)
    await expect(tool('Code')).not.toHaveAttribute('aria-keyshortcuts')

    const kept: string[] = []
    const listen = (event: KeyboardEvent) => {
      if (event.key.length === 1) kept.push(`${event.key.toLowerCase()}:${event.defaultPrevented}`)
    }
    document.addEventListener('keydown', listen)
    try {
      selectText(field, 'Ship')
      await press(chord('b'))
      await waitFor(() => expect(field).toHaveValue('**Ship** it'))
      await expect(selected(field)).toBe('Ship')
      selectText(field, 'it')
      await press(chord('i'))
      await waitFor(() => expect(field).toHaveValue('**Ship** _it_'))
      selectText(field, 'Ship')
      await press(chord('k'))
      await waitFor(() => expect(field).toHaveValue('**[Ship]()** _it_'))
      await expect(caret(field)).toEqual([9, 9])
      // Another chord is the browser's.
      await press(chord('u'))
      await expect(kept).toEqual(['b:true', 'i:true', 'k:true', 'u:false'])
    } finally {
      document.removeEventListener('keydown', listen)
    }
  },
}

// A shortcut works only while its tool is in the toolbar.
export const ShortcutsFollowTools: Story = {
  name: 'Shortcuts follow the tools',
  args: { defaultValue: 'Ship it', tools: ['bold'] },
  play: async ({ canvasElement }) => {
    const { field, tools } = editor(canvasElement)
    await expect(tools().map(button => button.getAttribute('aria-label'))).toEqual(['Bold'])
    const kept: boolean[] = []
    const listen = (event: KeyboardEvent) => { if (event.key.toLowerCase() === 'i') kept.push(event.defaultPrevented) }
    document.addEventListener('keydown', listen)
    try {
      selectText(field, 'it')
      await press(chord('i'))
      await expect(kept).toEqual([false])
      await expect(field).toHaveValue('Ship it')
      await press(chord('b'))
      await waitFor(() => expect(field).toHaveValue('Ship **it**'))
    } finally {
      document.removeEventListener('keydown', listen)
    }
  },
}

// The image tool waits for onImage (the button busy meanwhile), then inserts
// `![alt](url)` at the caret, alt text escaped and the URL's spaces encoded.
// Null inserts nothing; a selection becomes the alt text when the callback
// gives none; with no alt text at all the caret waits in the brackets.
let resolveImage: ((image: { url: string; alt?: string } | null) => void) | undefined
const pickImage = () => new Promise<{ url: string; alt?: string } | null>(resolve => { resolveImage = resolve })
export const Image: Story = {
  args: { defaultValue: 'Before after', onImage: pickImage },
  play: async ({ canvasElement }) => {
    const { field, tool, tools } = editor(canvasElement)
    await expect(tools().at(-1)).toHaveAccessibleName('Image')
    await expect(tools().at(-1)?.previousElementSibling).toHaveClass('sl-markdown-toolbar-separator')

    caretAt(field, 7)
    await realClick(tool('Image'))
    await waitFor(() => expect(tool('Image')).toHaveAttribute('aria-busy', 'true'))
    resolveImage?.({ url: 'https://example.com/shot one.png', alt: 'Shot [1]' })
    const shot = '![Shot \\[1\\]](https://example.com/shot%20one.png)'
    await waitFor(() => expect(field).toHaveValue(`Before ${shot}after`))
    await expect(tool('Image')).not.toHaveAttribute('aria-busy')
    await expect(field).toHaveFocus()
    await expect(caret(field)).toEqual([7 + shot.length, 7 + shot.length])

    // Cancelled: nothing changes.
    await realClick(tool('Image'))
    await waitFor(() => expect(tool('Image')).toHaveAttribute('aria-busy', 'true'))
    resolveImage?.(null)
    await waitFor(() => expect(tool('Image')).not.toHaveAttribute('aria-busy'))
    await expect(field).toHaveValue(`Before ${shot}after`)

    selectText(field, 'after')
    await realClick(tool('Image'))
    await waitFor(() => expect(tool('Image')).toHaveAttribute('aria-busy', 'true'))
    resolveImage?.({ url: '/a.png' })
    await waitFor(() => expect(field).toHaveValue(`Before ${shot}![after](/a.png)`))

    caretAt(field, 0)
    await realClick(tool('Image'))
    await waitFor(() => expect(tool('Image')).toHaveAttribute('aria-busy', 'true'))
    resolveImage?.({ url: '/b.png' })
    await waitFor(() => expect(field).toHaveValue(`![](/b.png)Before ${shot}![after](/a.png)`))
    await expect(caret(field)).toEqual([2, 2])
  },
}

// Write and Preview: the preview shows your renderer's output in a region
// named "Preview"; the textarea stays in the form, hidden, and the tools are
// off. Back to Write puts focus in the field. Arrow keys switch too, and blank
// text previews as "Nothing to preview".
export const WriteAndPreview: Story = {
  name: 'Write and preview',
  args: { name: 'body', defaultValue: 'Hello **world**', renderPreview: text => plainPreview(text.replace(/\*\*/g, '')) },
  render: args => <form aria-label="Post" style={{ maxWidth: 560 }}><MarkdownEditor {...args} /></form>,
  play: async ({ canvasElement }) => {
    const { canvas, field, frame, tools, mode } = editor(canvasElement)
    const form = canvasElement.querySelector('form') as HTMLFormElement
    await expect(canvas.getByRole('radiogroup', { name: 'Editor mode' })).toBeVisible()
    await expect(canvas.queryByRole('region', { name: 'Preview' })).toBeNull()

    await realClick(mode('Preview'))
    const region = await canvas.findByRole('region', { name: 'Preview' })
    await expect(region).toHaveTextContent('Hello world')
    await expect(field).not.toBeVisible()
    await expect(frame).toHaveAttribute('data-mode', 'preview')
    await expect(new FormData(form).get('body')).toBe('Hello **world**')
    for (const button of tools()) await expect(button).toBeDisabled()

    await realClick(mode('Write'))
    await waitFor(() => expect(field).toHaveFocus())
    await expect(field).toBeVisible()
    await expect(canvas.queryByRole('region', { name: 'Preview' })).toBeNull()
    for (const button of tools()) await expect(button).toBeEnabled()

    // The switch is a radiogroup: the arrows choose.
    mode('Write').focus()
    await press('{ArrowRight}')
    await waitFor(() => expect(mode('Preview')).toHaveAttribute('aria-checked', 'true'))
    await expect(canvas.getByRole('region', { name: 'Preview' })).toBeVisible()
    await press('{ArrowLeft}')
    await waitFor(() => expect(field).toHaveFocus())

    await userEvent.clear(field)
    await realClick(mode('Preview'))
    const empty = await canvas.findByRole('region', { name: 'Preview' })
    await expect(empty).toHaveTextContent('Nothing to preview')
    await expect(empty).toHaveAttribute('data-empty')
    await expect(canvasElement.querySelector('.story-preview')).toBeNull()
  },
}

// The preview takes the field's box. Taller than that, it scrolls, and only
// then is it in the tab order, so a keyboard can scroll it.
export const PreviewScrolls: Story = {
  name: 'Preview scrolls',
  args: { rows: 3, defaultValue: Array.from({ length: 12 }, (_, line) => `Line ${line + 1}`).join('\n'), renderPreview: plainPreview },
  play: async ({ canvasElement }) => {
    const { canvas, field, mode } = editor(canvasElement)
    const height = field.offsetHeight
    await realClick(mode('Preview'))
    const region = await canvas.findByRole('region', { name: 'Preview' })
    await expect(region.offsetHeight).toBe(height)
    await waitFor(() => expect(region).toHaveAttribute('tabindex', '0'))
    await expect(region.scrollHeight).toBeGreaterThan(region.clientHeight)

    await realClick(mode('Write'))
    await waitFor(() => expect(field).toHaveFocus())
    field.select()
    await userEvent.keyboard('Short')
    await realClick(mode('Preview'))
    const short = await canvas.findByRole('region', { name: 'Preview' })
    await waitFor(() => expect(short).not.toHaveAttribute('tabindex'))
  },
}

// Controlled: the text and the mode are the caller's. A tool's edit and typing
// both come back through onValueChange; a value set from outside shows; a
// caller that keeps its value turns the edit down.
function ControlledEditor(props: MarkdownEditorProps) {
  const [value, setValue] = useState('Draft')
  const [mode, setMode] = useState<'write' | 'preview'>('write')
  return <Stack gap={10} style={{ maxWidth: 560 }}>
    <MarkdownEditor {...props} value={value} onValueChange={next => { setValue(next); props.onValueChange?.(next) }}
      mode={mode} onModeChange={next => { setMode(next); props.onModeChange?.(next) }} renderPreview={plainPreview} />
    <Row>
      <Button size="sm" onClick={() => setValue('Set from outside')}>Replace</Button>
      <Button size="sm" onClick={() => setMode(current => current === 'write' ? 'preview' : 'write')}>Toggle mode</Button>
    </Row>
    <output data-testid="value">{value}</output>
  </Stack>
}
export const Controlled: Story = {
  args: { onValueChange: fn(), onModeChange: fn() },
  render: args => <Stack gap={24}>
    <ControlledEditor {...args} />
    <div data-testid="locked"><MarkdownEditor label="Locked" value="Fixed" onValueChange={args.onValueChange} /></div>
  </Stack>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const { field, tool, mode } = editor(canvasElement.querySelector('.sl-markdown-editor')?.parentElement as HTMLElement)
    selectText(field, 'Draft')
    await realClick(tool('Bold'))
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('**Draft**'))
    await expect(field).toHaveValue('**Draft**')
    await expect(canvas.getByTestId('value')).toHaveTextContent('**Draft**')
    await expect(selected(field)).toBe('Draft')
    await userEvent.type(field, '!', { initialSelectionStart: field.value.length, initialSelectionEnd: field.value.length })
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('**Draft**!'))

    await realClick(canvas.getByRole('button', { name: 'Replace' }))
    await waitFor(() => expect(field).toHaveValue('Set from outside'))

    await realClick(mode('Preview'))
    await waitFor(() => expect(args.onModeChange).toHaveBeenLastCalledWith('preview'))
    await expect(canvas.getByRole('region', { name: 'Preview' })).toHaveTextContent('Set from outside')
    await realClick(canvas.getByRole('button', { name: 'Toggle mode' }))
    await waitFor(() => expect(canvas.queryByRole('region', { name: 'Preview' })).toBeNull())
    await expect(field).toBeVisible()

    const locked = editor(canvas.getByTestId('locked'))
    selectText(locked.field, 'Fixed')
    await realClick(locked.tool('Bold'))
    await waitFor(() => expect(args.onValueChange).toHaveBeenLastCalledWith('**Fixed**'))
    await waitFor(() => expect(locked.field).toHaveValue('Fixed'))
  },
}

// Uncontrolled: it keeps its own text from defaultValue and reports each
// change, typed or from a tool, through onValueChange and the textarea's onChange.
export const Uncontrolled: Story = {
  args: { defaultValue: 'Notes', onValueChange: fn(), onChange: fn() },
  play: async ({ canvasElement, args }) => {
    const { field, tool } = editor(canvasElement)
    await expect(field).toHaveValue('Notes')
    await userEvent.type(field, ' more', { initialSelectionStart: 5, initialSelectionEnd: 5 })
    await expect(field).toHaveValue('Notes more')
    await expect(args.onValueChange).toHaveBeenLastCalledWith('Notes more')
    await expect(args.onChange).toHaveBeenCalledTimes(5)
    selectText(field, 'Notes')
    await realClick(tool('Bold'))
    await waitFor(() => expect(field).toHaveValue('**Notes** more'))
    await expect(args.onValueChange).toHaveBeenLastCalledWith('**Notes** more')
    await expect(args.onChange).toHaveBeenCalledTimes(6)
  },
}

// The browser's undo takes a tool's edit back, as it would typing.
export const Undo: Story = {
  args: { defaultValue: 'Hello world' },
  play: async ({ canvasElement }) => {
    const { field, tool } = editor(canvasElement)
    selectText(field, 'world')
    await realClick(tool('Bold'))
    await waitFor(() => expect(field).toHaveValue('Hello **world**'))
    await realClick(tool('Quote'))
    await waitFor(() => expect(field).toHaveValue('> Hello **world**'))
    document.execCommand('undo')
    await waitFor(() => expect(field).toHaveValue('Hello **world**'))
    document.execCommand('undo')
    await waitFor(() => expect(field).toHaveValue('Hello world'))
  },
}

// In a Field: the label names the textarea and the toolbar controls it; the
// description and, while invalid, the error describe it; invalid and
// required reach it, and the frame turns danger.
export const InField: Story = {
  name: 'In a field',
  render: ({ label: _label, ...args }) => <Field invalid required style={{ maxWidth: 560 }}>
    <Field.Label>Body</Field.Label>
    <MarkdownEditor {...args} renderPreview={plainPreview} />
    <Field.Description>Markdown is saved as text.</Field.Description>
    <Field.Error>Write a body.</Field.Error>
  </Field>,
  play: async ({ canvasElement }) => {
    const { canvas, frame, toolbar } = editor(canvasElement)
    const field = canvas.getByRole('textbox', { name: 'Body' })
    await expect(field).not.toHaveAttribute('aria-label')
    await expect(canvasElement.querySelector('label')).toHaveAttribute('for', field.id)
    await expect(toolbar()).toHaveAttribute('aria-controls', field.id)
    await expect(field).toBeRequired()
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(field).toHaveAccessibleDescription('Markdown is saved as text. Write a body.')
    await expect(frame).toHaveAttribute('data-invalid')
    await expect(getComputedStyle(frame).borderTopColor).toBe(getComputedStyle(canvasElement.querySelector('.sl-field-error') as HTMLElement).color)
  },
}

// A disabled field disables the textarea, every tool and the switch. A
// read-only one keeps its text out of reach of the tools and shortcuts but
// still previews.
export const DisabledAndReadOnly: Story = {
  name: 'Disabled and read-only',
  render: () => <Stack gap={18} style={{ maxWidth: 560 }}>
    <Field disabled>
      <Field.Label>Locked</Field.Label>
      <MarkdownEditor defaultValue="Frozen while the run goes." renderPreview={plainPreview} />
    </Field>
    <Field readOnly>
      <Field.Label>Published</Field.Label>
      <MarkdownEditor defaultValue="Out in the changelog." renderPreview={plainPreview} />
    </Field>
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const lockedField = canvas.getByRole('textbox', { name: 'Locked' })
    const locked = editor(lockedField.closest('.sl-markdown-editor')?.parentElement as HTMLElement)
    await expect(lockedField).toBeDisabled()
    await expect(lockedField.closest('.sl-markdown-editor')).toHaveAttribute('data-disabled')
    for (const button of locked.tools()) await expect(button).toBeDisabled()
    await expect(locked.mode('Write')).toBeDisabled()
    await expect(locked.mode('Preview')).toBeDisabled()

    const publishedField = canvas.getByRole<HTMLTextAreaElement>('textbox', { name: 'Published' })
    const published = editor(publishedField.closest('.sl-markdown-editor')?.parentElement as HTMLElement)
    await expect(publishedField).toHaveAttribute('readonly')
    await expect(publishedField.closest('.sl-markdown-editor')).toHaveAttribute('data-readonly')
    for (const button of published.tools()) await expect(button).toBeDisabled()
    selectText(publishedField, 'Out')
    await press(chord('b'))
    await expect(publishedField).toHaveValue('Out in the changelog.')
    await realClick(published.mode('Preview'))
    await expect(await published.canvas.findByRole('region', { name: 'Preview' })).toHaveTextContent('Out in the changelog.')
  },
}

// The toolbar is one tab stop. The arrows move along it (and wrap), Home and
// End jump to the ends; Tab leaves it for the field. Enter or Space on a tool
// edits and returns focus to the field, and the tool keeps the tab stop.
export const ToolbarKeys: Story = {
  name: 'Toolbar keys',
  args: { defaultValue: 'Hello world' },
  render: args => <Stack gap={10} style={{ maxWidth: 560 }}>
    <Button size="sm">Before</Button>
    <MarkdownEditor {...args} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const { canvas, field, tool, tools } = editor(canvasElement)
    canvas.getByRole('button', { name: 'Before' }).focus()
    await press('{Tab}')
    await waitFor(() => expect(tool('Bold')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(tool('Italic')).toHaveFocus())
    await expect(tabStops(tools())).toEqual([tool('Italic')])
    await press('{End}')
    await waitFor(() => expect(tool('Quote')).toHaveFocus())
    await press('{Home}')
    await waitFor(() => expect(tool('Bold')).toHaveFocus())
    await press('{ArrowLeft}')
    await waitFor(() => expect(tool('Quote')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(tool('Bold')).toHaveFocus())
    await press('{Tab}')
    await waitFor(() => expect(field).toHaveFocus())

    selectText(field, 'world')
    await press('{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(tool('Bold')).toHaveFocus())
    await press('{ArrowRight}')
    await press('{Enter}')
    await waitFor(() => expect(field).toHaveValue('Hello _world_'))
    await expect(field).toHaveFocus()
    await expect(selected(field)).toBe('world')
    await press('{Shift>}{Tab}{/Shift}')
    await waitFor(() => expect(tool('Italic')).toHaveFocus())
    await press(' ')
    await waitFor(() => expect(field).toHaveValue('Hello world'))
    await expect(field).toHaveFocus()
    await expect(tabStops(tools())).toEqual([tool('Italic')])
  },
}

// Each tool's tooltip reads its name, and its key caps for Bold, Italic and
// Link, on keyboard focus; it describes the button, which keeps its own name.
export const Tooltips: Story = {
  play: async ({ canvasElement }) => {
    const { tool } = editor(canvasElement)
    const body = within(canvasElement.ownerDocument.body)
    tool('Bold').focus()
    await press('{ArrowRight}{ArrowLeft}')
    const tip = await body.findByRole('tooltip', {}, { timeout: 2000 })
    await expect(tip).toHaveTextContent(mod() === 'Meta' ? 'Bold⌘B' : 'BoldCtrlB')
    await expect(tip.querySelectorAll('.sl-kbd')).toHaveLength(2)
    await expect(tool('Bold')).toHaveAccessibleName('Bold')
    await expect(tool('Bold').getAttribute('aria-describedby')).toContain(tip.id)
    await press('{ArrowRight}{ArrowRight}{ArrowRight}')
    await waitFor(() => expect(body.getByRole('tooltip')).toHaveTextContent(/^Code$/))
  },
}

// Which tools show: a list of your own, in your order; the image tool only
// with onImage, last by default.
export const Tools: Story = {
  render: () => <Stack gap={18} style={{ maxWidth: 560 }}>
    <MarkdownEditor label="Short" tools={['bold', 'italic', 'code', 'link']} />
    <MarkdownEditor label="No picker" tools={['image', 'bold']} />
    <MarkdownEditor label="With picker" onImage={() => null} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const names = (label: string) => {
      const frame = canvas.getByRole('textbox', { name: label }).closest('.sl-markdown-editor') as HTMLElement
      return Array.from(frame.querySelectorAll('.sl-markdown-tool')).map(button => button.getAttribute('aria-label'))
    }
    await expect(names('Short')).toEqual(['Bold', 'Italic', 'Code', 'Link'])
    await expect(names('No picker')).toEqual(['Bold'])
    await expect(names('With picker')).toEqual(['Bold', 'Italic', 'Link', 'Code', 'Bulleted list', 'Numbered list', 'Quote', 'Image'])
  },
}

// Sizes: sm sets smaller text for comments, lg larger tools and padding.
export const Sizes: Story = {
  render: () => <Stack gap={18} style={{ maxWidth: 560 }}>
    <MarkdownEditor label="Small" size="sm" rows={2} />
    <MarkdownEditor label="Medium" rows={2} />
    <MarkdownEditor label="Large" size="lg" rows={2} />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const field = (name: string) => canvas.getByRole('textbox', { name })
    const bold = (name: string) => within(field(name).closest('.sl-markdown-editor') as HTMLElement).getByRole('button', { name: 'Bold' })
    await expect(field('Small').closest('.sl-markdown-editor')).toHaveAttribute('data-size', 'sm')
    await expect(Number.parseFloat(getComputedStyle(field('Small')).fontSize)).toBeLessThan(Number.parseFloat(getComputedStyle(field('Medium')).fontSize))
    await expect(bold('Small')).toHaveAttribute('data-size', 'sm')
    await expect(bold('Medium')).toHaveAttribute('data-size', 'sm')
    await expect(bold('Large')).toHaveAttribute('data-size', 'md')
    await expect(bold('Large').offsetHeight).toBeGreaterThan(bold('Medium').offsetHeight)
  },
}

// Right to left: the tools run from the right, so ArrowLeft moves on; the
// mode switch sits at the bar's left end.
export const RightToLeft: Story = {
  name: 'Right to left',
  args: { renderPreview: plainPreview },
  render: args => <Slant dir="rtl"><div style={{ maxWidth: 560 }}><MarkdownEditor {...args} /></div></Slant>,
  play: async ({ canvasElement }) => {
    const { tool, mode } = editor(canvasElement)
    await expect(tool('Italic').getBoundingClientRect().left).toBeLessThan(tool('Bold').getBoundingClientRect().left)
    await expect(mode('Preview').getBoundingClientRect().right).toBeLessThan(tool('Quote').getBoundingClientRect().left)
    tool('Bold').focus()
    await press('{ArrowLeft}')
    await waitFor(() => expect(tool('Italic')).toHaveFocus())
    await press('{ArrowRight}')
    await waitFor(() => expect(tool('Bold')).toHaveFocus())
  },
}

// The ref and every attribute reach the textarea; className and style the frame.
const editorRef = createRef<HTMLTextAreaElement>()
export const Ref: Story = {
  render: args => <MarkdownEditor {...args} ref={editorRef} name="notes" className="notes" style={{ maxWidth: 360 }} data-testid="notes" placeholder="Notes" />,
  play: async ({ canvasElement }) => {
    const { field, frame } = editor(canvasElement)
    await expect(editorRef.current).toBe(field)
    await expect(field).toHaveAttribute('data-testid', 'notes')
    await expect(field).toHaveAttribute('name', 'notes')
    await expect(field).toHaveAttribute('placeholder', 'Notes')
    await expect(frame).toHaveClass('sl-markdown-editor', 'notes')
    await expect(frame.style.maxWidth).toBe('360px')
    await expect(field).not.toHaveClass('notes')
  },
}

export const DocsDemo = docsDemo('markdown-editor')
