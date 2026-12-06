import type { Meta, StoryObj } from '@storybook/react-vite'
import { Slant, Stack, Terminal } from '@tutn/slant'
import { createRef, useState, type CSSProperties } from 'react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'
import { press, realClick } from '../../support/input'
import { docsDemo, slantStory } from '../../support/slant'

const writeText = fn(async (_text: string) => {})
function clipboard(write: ((text: string) => Promise<void>) | undefined) {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: write ? { writeText: write } : undefined })
  return () => {
    if (original) Object.defineProperty(navigator, 'clipboard', original)
    else Reflect.deleteProperty(navigator, 'clipboard')
  }
}

const meta = {
  title: 'Slant/Media/Terminal',
  component: Terminal,
  tags: ['slant'],
  ...slantStory,
  beforeEach: () => clipboard(writeText),
  args: { title: 'Working tree', code: 'git status --short\ngit diff --stat' },
} satisfies Meta<typeof Terminal>
export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {
  play: async ({ canvasElement }) => {
    const region = within(canvasElement).getByRole('region', { name: 'Working tree code' })
    await expect(region.querySelector('code')?.textContent).toBe('git status --short\ngit diff --stat')
    await expect(region).not.toHaveAttribute('tabindex')
  },
}

export const CopySource: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Copy code' }))
    await expect(writeText).toHaveBeenCalledWith('git status --short\ngit diff --stat')
    await expect(canvas.getByRole('status')).toHaveTextContent('Copied to clipboard.')
  },
}

export const CopyFailure: Story = {
  beforeEach: () => clipboard(fn(async () => { throw new Error('Permission denied') })),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Copy code' }))
    await expect(canvas.getByRole('status')).toHaveTextContent('Could not copy. Select the code and copy it manually.')
    await expect(canvas.queryByText('Copied')).toBeNull()
  },
}

export const ClipboardUnavailable: Story = {
  beforeEach: () => clipboard(undefined),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Copy code' }))
    await expect(canvas.getByRole('status')).toHaveTextContent('Could not copy.')
  },
}

export const ReadOnly: Story = {
  args: { copy: false },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button')).toBeNull()
  },
}

export const LiteralSource: Story = {
  args: { title: 'template.html', code: '<script>alert("This is text")</script>\n  <main>Hello</main>\n' },
  play: async ({ canvasElement }) => {
    const region = within(canvasElement).getByRole('region', { name: 'template.html code' })
    await expect(region.querySelector('script')).toBeNull()
    await expect(region.querySelector('code')?.textContent).toBe('<script>alert("This is text")</script>\n  <main>Hello</main>\n')
  },
}

export const Overflow: Story = {
  render: args => <div style={{ width: 240, maxWidth: '100%' }} data-testid="container">
    <Terminal {...args} code={'a-long-command --configuration=studio-settings.json --output=field-notes.json\n'.repeat(12)}
      style={{ '--sl-terminal-max-height': '140px' } as CSSProperties} />
  </div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const region = canvas.getByRole('region', { name: 'Working tree code' })
    await waitFor(() => expect(region).toHaveAttribute('tabindex', '0'))
    region.focus()
    await expect(region).toHaveFocus()
    await expect(region.scrollWidth).toBeGreaterThan(region.clientWidth)
    await expect(region.scrollHeight).toBeGreaterThan(region.clientHeight)
    const container = canvas.getByTestId('container')
    await expect(container.scrollWidth).toBeLessThanOrEqual(container.clientWidth)
  },
}

const terminalRef = createRef<HTMLDivElement>()
export const RefAndAttributes: Story = {
  render: args => <Terminal {...args} ref={terminalRef} className="example-source" data-testid="terminal" style={{ maxWidth: 440 }} />,
  play: async ({ canvasElement }) => {
    const terminal = within(canvasElement).getByTestId('terminal')
    await expect(terminalRef.current).toBe(terminal)
    await expect(terminal).toHaveClass('sl-terminal', 'example-source')
    await expect(terminal.style.maxWidth).toBe('440px')
  },
}

// ANSI: an SGR sequence, ESC[…m.
const esc = '\x1b'
const sgr = (codes: string) => `${esc}[${codes}m`
const colourNames = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'] as const
type ColourName = typeof colourNames[number]

// What each colour computes to: the tokens terminal.css maps it to.
const foregroundTokens: Record<ColourName, string> = {
  black: 'var(--sl-muted)', red: 'var(--sl-danger)', green: 'var(--sl-success)', yellow: 'var(--sl-warning)', blue: 'var(--sl-accent)',
  magenta: 'color-mix(in srgb, var(--sl-chart-5) 60%, var(--sl-text))', cyan: 'color-mix(in srgb, var(--sl-chart-1) 60%, var(--sl-text))', white: 'var(--sl-text)',
}
const backgroundTokens: Record<ColourName, string> = {
  black: 'color-mix(in srgb, var(--sl-muted) 16%, var(--sl-surface))', red: 'var(--sl-danger-soft)', green: 'var(--sl-success-soft)',
  yellow: 'var(--sl-warning-soft)', blue: 'var(--sl-accent-soft)', magenta: 'color-mix(in srgb, var(--sl-chart-5) 16%, var(--sl-surface))',
  cyan: 'color-mix(in srgb, var(--sl-chart-1) 16%, var(--sl-surface))', white: 'color-mix(in srgb, var(--sl-text) 16%, var(--sl-surface))',
}

// The value a CSS colour computes to inside an element, to compare with a run's own.
function computed(inside: Element, property: 'color' | 'backgroundColor', value: string) {
  const probe = document.createElement('span')
  probe.style[property] = value
  inside.append(probe)
  const result = getComputedStyle(probe)[property]
  probe.remove()
  return result
}
const codeOf = (terminal: Element) => {
  const code = terminal.querySelector('code')
  if (!code) throw new Error('No code in the terminal')
  return code
}
const runs = (terminal: Element) => Array.from(terminal.querySelectorAll<HTMLElement>('.sl-terminal-ansi'))
const run = (terminal: Element, text: string) => {
  const found = runs(terminal).find(element => element.textContent === text)
  if (!found) throw new Error(`No run reading "${text}"`)
  return found
}

// The eight colours, then their bright twins (90–97), each on a token that holds contrast in every theme.
const foreground = `${colourNames.map((name, index) => `${sgr(String(30 + index))}${name}${sgr('39')}`).join(' ')}\n${
  colourNames.map((name, index) => `${sgr(String(90 + index))}bright-${name}${sgr('0')}`).join(' ')}`
// Backgrounds (40–47), then bright ones (100–107) with a foreground set too: on a background the text is always body text.
const background = `${colourNames.map((name, index) => `${sgr(String(40 + index))} ${name} ${sgr('49')}`).join(' ')}\n${
  colourNames.map((name, index) => `${sgr(`${100 + index};${30 + index}`)} bright-${name} ${sgr('0')}`).join(' ')}`

export const AnsiColours: Story = {
  name: 'ANSI colours',
  render: () => <Stack gap={12}>
    <Terminal title="Foreground" code={foreground} data-testid="foreground" />
    <Terminal title="Background" code={background} data-testid="background" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const fg = canvas.getByTestId('foreground')
    await expect(codeOf(fg).textContent).toBe(`${colourNames.join(' ')}\n${colourNames.map(name => `bright-${name}`).join(' ')}`)
    await expect(runs(fg).map(element => element.dataset.fg)).toEqual([...colourNames, ...colourNames])
    for (const name of colourNames) {
      const expected = computed(fg, 'color', foregroundTokens[name])
      await expect(getComputedStyle(run(fg, name)).color).toBe(expected)
      await expect(getComputedStyle(run(fg, `bright-${name}`)).color).toBe(expected)
    }
    // Eight different colours, so none of the matches above is a fallback to the inherited text colour.
    await expect(new Set(colourNames.map(name => getComputedStyle(run(fg, name)).color)).size).toBe(8)

    const bg = canvas.getByTestId('background')
    const text = computed(bg, 'color', 'var(--sl-text)')
    for (const name of colourNames) {
      const plainRun = run(bg, ` ${name} `), brightRun = run(bg, ` bright-${name} `)
      await expect(plainRun).toHaveAttribute('data-bg', name)
      await expect(brightRun).toHaveAttribute('data-fg', name)
      const expected = computed(bg, 'backgroundColor', backgroundTokens[name])
      for (const element of [plainRun, brightRun]) {
        await expect(getComputedStyle(element).backgroundColor).toBe(expected)
        await expect(getComputedStyle(element).color).toBe(text)
      }
    }
  },
}

// Bold, dim, italic, underline and inverse, and the codes that turn each off.
export const AnsiStyles: Story = {
  name: 'ANSI styles and resets',
  args: {
    title: 'Styles',
    code: `${sgr('1')}bold${sgr('22')} ${sgr('2')}dim${sgr('22')} ${sgr('3')}italic${sgr('23')} ${sgr('4')}underline${sgr('24')} `
      + `${sgr('7')}inverse${sgr('27')} ${sgr('7;31')}inverse-red${sgr('0')}\n`
      + `${sgr('1;31')}A${sgr('22')}B${sgr('39')}C ${sgr('1;3;4;32')}all${sgr('')}after ${sgr('41')}on-red${sgr('49')}off`,
  },
  play: async ({ canvasElement }) => {
    const terminal = canvasElement.querySelector('.sl-terminal')
    if (!terminal) throw new Error('No terminal')
    await expect(codeOf(terminal).textContent).toBe('bold dim italic underline inverse inverse-red\nABC allafter on-redoff')
    await expect(getComputedStyle(run(terminal, 'bold')).fontWeight).toBe('700')
    await expect(getComputedStyle(run(terminal, 'dim')).color).toBe(computed(terminal, 'color', 'var(--sl-muted)'))
    await expect(getComputedStyle(run(terminal, 'italic')).fontStyle).toBe('italic')
    await expect(getComputedStyle(run(terminal, 'underline')).textDecorationLine).toBe('underline')
    // Inverse: the page's background colour on the foreground colour, body text by default.
    const background = computed(terminal, 'color', 'var(--sl-bg)')
    await expect(getComputedStyle(run(terminal, 'inverse')).color).toBe(background)
    await expect(getComputedStyle(run(terminal, 'inverse')).backgroundColor).toBe(computed(terminal, 'backgroundColor', 'var(--sl-text)'))
    await expect(getComputedStyle(run(terminal, 'inverse-red')).backgroundColor).toBe(computed(terminal, 'backgroundColor', 'var(--sl-danger)'))
    // 22 ends bold but keeps the colour, 39 ends the colour; C is plain text again.
    await expect(run(terminal, 'A')).toHaveAttribute('data-bold')
    await expect(run(terminal, 'A')).toHaveAttribute('data-fg', 'red')
    await expect(run(terminal, 'B')).not.toHaveAttribute('data-bold')
    await expect(run(terminal, 'B')).toHaveAttribute('data-fg', 'red')
    await expect(runs(terminal).some(element => element.textContent?.includes('C'))).toBe(false)
    // ESC[m resets everything at once; 49 ends a background.
    const all = run(terminal, 'all')
    for (const attribute of ['data-bold', 'data-italic', 'data-underline']) await expect(all).toHaveAttribute(attribute)
    await expect(all).toHaveAttribute('data-fg', 'green')
    await expect(runs(terminal).some(element => element.textContent?.includes('after'))).toBe(false)
    await expect(run(terminal, 'on-red')).toHaveAttribute('data-bg', 'red')
    await expect(runs(terminal).some(element => element.textContent?.includes('off'))).toBe(false)
  },
}

// 256-colour and truecolor take the nearest of the eight: colours by hue,
// greys black or white by lightness; a malformed one drops to the default.
export const AnsiExtendedColours: Story = {
  name: '256 colours and truecolor',
  args: {
    title: 'Extended colours',
    code: `${sgr('38;5;196')}c196${sgr('0')} ${sgr('38;5;46')}c46${sgr('0')} ${sgr('38;5;21')}c21${sgr('0')} ${sgr('38;5;9')}c9${sgr('0')} `
      + `${sgr('38;5;240')}c240${sgr('0')} ${sgr('38;5;252')}c252${sgr('0')} ${sgr('48;5;226')}b226${sgr('0')}\n`
      + `${sgr('38;2;200;0;200')}rgb-magenta${sgr('0')} ${sgr('38:2::0:200:200')}colon-cyan${sgr('0')} ${sgr('38;2;120;0;0')}dark-red${sgr('0')} `
      + `${sgr('38;5;300')}out-of-range${sgr('0')} ${sgr('38;5;208;1')}orange-bold${sgr('0')}`,
  },
  play: async ({ canvasElement }) => {
    const terminal = canvasElement.querySelector('.sl-terminal')
    if (!terminal) throw new Error('No terminal')
    const expected: [string, string][] = [['c196', 'red'], ['c46', 'green'], ['c21', 'blue'], ['c9', 'red'], ['c240', 'black'], ['c252', 'white'],
      ['rgb-magenta', 'magenta'], ['colon-cyan', 'cyan'], ['dark-red', 'red'], ['orange-bold', 'yellow']]
    for (const [text, colour] of expected) await expect(run(terminal, text)).toHaveAttribute('data-fg', colour)
    await expect(run(terminal, 'b226')).toHaveAttribute('data-bg', 'yellow')
    // The parameter after a 256-colour index is read on its own: bold.
    await expect(run(terminal, 'orange-bold')).toHaveAttribute('data-bold')
    await expect(runs(terminal).some(element => element.textContent === 'out-of-range')).toBe(false)
  },
}

// Cursor moves, OSC titles and links and charset switches are dropped from
// the view and from the copy; only the text is left.
const noisy = `${esc}]0;npm test\x07${sgr('32')}ok${sgr('39')} passes\n${esc}[2K${esc}[1G${esc}[?25lsee ${esc}]8;;https://example.com/docs${esc}\\the docs${esc}]8;;${esc}\\ ${esc}(Bdone${esc}[?25h\n`
const clean = 'ok passes\nsee the docs done\n'
export const StripOnCopy: Story = {
  name: 'Escapes stripped from view and copy',
  args: { title: 'npm test', code: noisy },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const terminal = canvasElement.querySelector('.sl-terminal')
    if (!terminal) throw new Error('No terminal')
    await expect(codeOf(terminal).textContent).toBe(clean)
    await expect(run(terminal, 'ok')).toHaveAttribute('data-fg', 'green')
    await realClick(canvas.getByRole('button', { name: 'Copy code' }))
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith(clean))
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Copied to clipboard.'))
  },
}

// ansi={false} shows and copies the source exactly as supplied, escapes and all.
export const AnsiOff: Story = {
  name: 'ANSI off',
  args: { title: 'Raw', code: noisy, ansi: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const terminal = canvasElement.querySelector('.sl-terminal')
    if (!terminal) throw new Error('No terminal')
    await expect(codeOf(terminal).textContent).toBe(noisy)
    await expect(runs(terminal)).toEqual([])
    await realClick(canvas.getByRole('button', { name: 'Copy code' }))
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith(noisy))
  },
}

// Source without escapes is one text node in the code, as it always was.
export const PlainSource: Story = {
  name: 'Plain source unchanged',
  play: async ({ canvasElement }) => {
    const code = codeOf(canvasElement)
    await expect(code.childNodes.length).toBe(1)
    await expect(code.firstChild?.nodeType).toBe(Node.TEXT_NODE)
    await expect(code.textContent).toBe('git status --short\ngit diff --stat')
    await expect(canvasElement.querySelector('.sl-terminal-pre')).toHaveAttribute('dir', 'ltr')
  },
}

// The exit code as a mono badge between the title and Copy: success for 0, danger otherwise.
export const ExitCode: Story = {
  name: 'Exit code',
  render: args => <Stack gap={12}>
    <Terminal {...args} title="npm run build" code="built in 2.1s" exitCode={0} data-testid="passed" />
    <Terminal {...args} title="npm test" code={`${sgr('31')}1 failing${sgr('0')}`} exitCode={1} data-testid="failed" />
    <Terminal {...args} title="watch" code="waiting for changes" data-testid="none" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const passed = canvas.getByTestId('passed').querySelector('.sl-terminal-exit')
    await expect(passed).toHaveTextContent('Exit code 0')
    await expect(passed).toHaveClass('sl-badge')
    await expect(passed).toHaveAttribute('data-tone', 'success')
    await expect(passed).toHaveAttribute('data-mono', '')
    const failed = canvas.getByTestId('failed').querySelector('.sl-terminal-exit')
    await expect(failed).toHaveTextContent('Exit code 1')
    await expect(failed).toHaveAttribute('data-tone', 'danger')
    await expect(canvas.getByTestId('none').querySelector('.sl-terminal-exit')).toBeNull()
    const header = canvas.getByTestId('failed').querySelector('.sl-terminal-header')
    await expect(Array.from(header?.children ?? [], child => child.className.split(' ')[0]))
      .toEqual(['sl-terminal-pixel', 'sl-terminal-title', 'sl-badge', 'sl-btn'])
  },
}

// Sixty numbered lines and a final line break.
const longLog = `${Array.from({ length: 60 }, (_, index) => `line ${index + 1}`).join('\n')}\n`
const linesOf = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => `line ${from + index}`).join('\n')
const codes = (terminal: Element) => Array.from(terminal.querySelectorAll('.sl-terminal-pre code'), element => element.textContent)

// fold keeps the first and last 20 lines around a button that shows the
// rest. A click, Enter or Space opens and folds it again; the button stays in
// place between the halves and keeps focus. Copy writes every line.
export const Fold: Story = {
  args: { title: 'Build log', code: longLog, fold: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const terminal = canvasElement.querySelector('.sl-terminal')
    if (!terminal) throw new Error('No terminal')
    const button = canvas.getByRole('button', { name: 'Show 20 hidden lines' })
    await expect(button).toHaveAttribute('aria-expanded', 'false')
    await expect(button).toHaveClass('sl-terminal-fold')
    await expect(codes(terminal)).toEqual([linesOf(1, 20), `${linesOf(41, 60)}\n`])
    await expect(getComputedStyle(button).userSelect).toBe('none')

    await realClick(button)
    await waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'true'))
    await expect(button).toHaveTextContent('Fold the output')
    await expect(button).toHaveFocus()
    await expect(codes(terminal)).toEqual([linesOf(1, 20), `${linesOf(21, 60)}\n`])
    await expect(codes(terminal).join('\n')).toBe(longLog)

    await press('{Enter}')
    await waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'false'))
    await expect(button).toHaveAccessibleName('Show 20 hidden lines')
    await expect(button).toHaveFocus()
    await press(' ')
    await waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'true'))
    await expect(button).toHaveFocus()
    await press(' ')
    await waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'false'))

    await realClick(canvas.getByRole('button', { name: 'Copy code' }))
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith(longLog))
  },
}

// head and tail set how much shows. Output of head + tail + 1 lines or fewer
// (the final line break not counted) never folds; one more and it does.
export const FoldSizes: Story = {
  name: 'Fold sizes',
  render: () => <Stack gap={12}>
    <Terminal title="Eight lines" code={linesOf(1, 8)} fold={{ head: 2, tail: 3 }} data-testid="eight" />
    <Terminal title="Six lines" code={`${linesOf(1, 6)}\n`} fold={{ head: 2, tail: 3 }} data-testid="six" />
    <Terminal title="Seven lines" code={linesOf(1, 7)} fold={{ head: 2, tail: 3 }} data-testid="seven" />
    <Terminal title="Coloured" code={`${sgr('32')}${linesOf(1, 4)}${sgr('0')}\n${linesOf(5, 9)}`} fold={{ head: 1, tail: 1 }} data-testid="coloured" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const eight = canvas.getByTestId('eight')
    await expect(within(eight).getByRole('button', { name: 'Show 3 hidden lines' })).toBeVisible()
    await expect(codes(eight)).toEqual([linesOf(1, 2), linesOf(6, 8)])
    const six = canvas.getByTestId('six')
    await expect(six.querySelector('.sl-terminal-fold')).toBeNull()
    await expect(codes(six)).toEqual([`${linesOf(1, 6)}\n`])
    const seven = canvas.getByTestId('seven')
    await expect(within(seven).getByRole('button', { name: 'Show 2 hidden lines' })).toBeVisible()
    // A coloured run that spans the fold keeps its colour on both sides of it.
    const coloured = canvas.getByTestId('coloured')
    await expect(codes(coloured)).toEqual(['line 1', 'line 9'])
    await realClick(within(coloured).getByRole('button', { name: 'Show 7 hidden lines' }))
    await waitFor(() => expect(codes(coloured)).toEqual(['line 1', linesOf(2, 9)]))
    await expect(runs(coloured).map(element => element.textContent)).toEqual(['line 1', 'line 2', 'line 3', 'line 4'])
    for (const element of runs(coloured)) await expect(element).toHaveAttribute('data-fg', 'green')
  },
}

// expanded and onExpandedChange control the fold; defaultExpanded starts an uncontrolled one open.
function ControlledFold({ onExpandedChange }: { onExpandedChange: (expanded: boolean) => void }) {
  const [expanded, setExpanded] = useState(true)
  return <Stack gap={12}>
    <Terminal title="Controlled" code={linesOf(1, 9)} fold={{ head: 2, tail: 2 }} expanded={expanded}
      onExpandedChange={next => { setExpanded(next); onExpandedChange(next) }} data-testid="controlled" />
    <Terminal title="Held" code={linesOf(1, 9)} fold={{ head: 2, tail: 2 }} expanded={false} onExpandedChange={onExpandedChange} data-testid="held" />
    <Terminal title="Uncontrolled" code={linesOf(1, 9)} fold={{ head: 2, tail: 2 }} defaultExpanded data-testid="uncontrolled" />
  </Stack>
}
const onExpandedChange = fn()
export const FoldControlled: Story = {
  name: 'Fold controlled and uncontrolled',
  render: () => <ControlledFold onExpandedChange={onExpandedChange} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const controlled = within(canvas.getByTestId('controlled')).getByRole('button', { name: 'Fold the output' })
    await expect(controlled).toHaveAttribute('aria-expanded', 'true')
    await realClick(controlled)
    await waitFor(() => expect(controlled).toHaveAttribute('aria-expanded', 'false'))
    await expect(onExpandedChange).toHaveBeenLastCalledWith(false)
    await expect(controlled).toHaveAccessibleName('Show 5 hidden lines')

    // A parent that keeps expanded={false} hears the request and the fold stays shut.
    const held = within(canvas.getByTestId('held')).getByRole('button', { name: 'Show 5 hidden lines' })
    await realClick(held)
    await waitFor(() => expect(onExpandedChange).toHaveBeenLastCalledWith(true))
    await expect(held).toHaveAttribute('aria-expanded', 'false')

    const uncontrolled = within(canvas.getByTestId('uncontrolled')).getByRole('button', { name: 'Fold the output' })
    await expect(codes(canvas.getByTestId('uncontrolled'))).toEqual([linesOf(1, 2), linesOf(3, 9)])
    uncontrolled.focus()
    await press('{Enter}')
    await waitFor(() => expect(uncontrolled).toHaveAttribute('aria-expanded', 'false'))
    await expect(codes(canvas.getByTestId('uncontrolled'))).toEqual([linesOf(1, 2), linesOf(8, 9)])
  },
}

// Under RTL the header mirrors (title on the right, Copy on the left), the output stays left-to-right.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: args => <Slant dir="rtl"><Terminal {...args} exitCode={0} code={`${sgr('32')}ok${sgr('0')} done`} /></Slant>,
  play: async ({ canvasElement }) => {
    const terminal = canvasElement.querySelector<HTMLElement>('.sl-terminal')
    if (!terminal) throw new Error('No terminal')
    await expect(getComputedStyle(terminal).direction).toBe('rtl')
    const pre = terminal.querySelector('.sl-terminal-pre')
    if (!pre) throw new Error('No pre')
    await expect(pre).toHaveAttribute('dir', 'ltr')
    await expect(getComputedStyle(pre).direction).toBe('ltr')
    const title = terminal.querySelector('.sl-terminal-title')
    const badge = terminal.querySelector('.sl-terminal-exit')
    if (!title || !badge) throw new Error('No title or badge')
    await expect(badge.getBoundingClientRect().right).toBeLessThanOrEqual(title.getBoundingClientRect().left)
    await expect(within(terminal).getByRole('button', { name: 'Copy code' }).getBoundingClientRect().right).toBeLessThanOrEqual(badge.getBoundingClientRect().left)
  },
}

export const DocsDemo = docsDemo('terminal')
