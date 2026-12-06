import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, RollingNumber, Row, Slant, Stack, type RollingNumberProps } from '@tutn/slant'
import { createRef, useState } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { docsDemo, slantStory } from '../../support/slant'

// Answers the given media queries with fixed values and every other one as the
// browser does; returns the cleanup that puts the real matchMedia back.
function stubMedia(answers: Record<string, boolean>) {
  const original = window.matchMedia
  window.matchMedia = (query: string) => query in answers
    ? { matches: answers[query], media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false } as unknown as MediaQueryList
    : original.call(window, query)
  return () => { window.matchMedia = original }
}
const reducedMotion = '(prefers-reduced-motion: reduce)'

const meta = {
  title: 'Slant/Media/RollingNumber',
  component: RollingNumber,
  tags: ['slant'],
  ...slantStory,
  // Motion on, whatever the machine running the tests prefers.
  beforeEach: () => stubMedia({ [reducedMotion]: false }),
  args: { value: 1284, locale: 'en-US' },
} satisfies Meta<typeof RollingNumber>
export default meta
type Story = StoryObj<typeof meta>

const number = (canvas: HTMLElement) => {
  const root = canvas.querySelector<HTMLElement>('.sl-rolling-number')
  if (!root) throw new Error('No RollingNumber rendered')
  return root
}
// The visible cells that are not on their way out.
const cells = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>('.sl-rolling-number-digit, .sl-rolling-number-mark, .sl-rolling-number-symbol'))
  .filter(cell => !cell.hasAttribute('data-exiting'))
const columns = (root: HTMLElement) => cells(root).filter(cell => cell.classList.contains('sl-rolling-number-digit'))
// What the columns show: each column's digit, and the text between them.
const shown = (root: HTMLElement) => cells(root)
  .map(cell => cell.classList.contains('sl-rolling-number-digit') ? cell.querySelector('.sl-rolling-number-sizer')?.textContent : cell.textContent).join('')
const digits = (root: HTMLElement) => columns(root).map(column => Number(column.dataset.digit))
const written = (value: number, locale: string, format?: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, format).format(value)
// The strip's percent offsets at the start and end of its roll.
const rollOf = (column: HTMLElement) => {
  const animation = column.querySelector<HTMLElement>('.sl-rolling-number-strip')?.getAnimations()[0]
  const frames = (animation?.effect as KeyframeEffect | null)?.getKeyframes() ?? []
  return frames.map(frame => Number.parseFloat(/-?\d+(\.\d+)?/.exec(String(frame.transform))?.[0] ?? 'NaN'))
}
const finishAll = (root: HTMLElement) => { for (const animation of root.getAnimations({ subtree: true })) animation.finish() }

export const Playground: Story = {}
export const Currency: Story = { args: { value: 48210.4, format: { style: 'currency', currency: 'USD' } } }

// Screen readers get the formatted value, once, and nothing else: every other
// child of the root is hidden from them.
export const ScreenReaderText: Story = {
  name: 'Screen reader text',
  args: { value: 1234.5, format: { style: 'currency', currency: 'USD' } },
  play: async ({ canvasElement }) => {
    const root = number(canvasElement)
    const text = within(canvasElement).getByText('$1,234.50')
    await expect(text).toHaveClass('sl-sr')
    await expect(text.parentElement).toBe(root)
    const others = Array.from(root.children).filter(child => child !== text)
    await expect(others.length).toBe(1)
    for (const child of others) await expect(child).toHaveAttribute('aria-hidden', 'true')
    await expect(root).not.toHaveAttribute('aria-live')
  },
}

// One column per digit of the formatted string, in order; separators are text between them.
export const Columns: Story = {
  args: { value: 1234567.89, format: { minimumFractionDigits: 2 } },
  play: async ({ canvasElement }) => {
    const root = number(canvasElement)
    await expect(shown(root)).toBe('1,234,567.89')
    await expect(digits(root)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    await expect(root.querySelectorAll('.sl-rolling-number-mark').length).toBe(3)
    // Each strip holds the digits twice, so a roll can wrap.
    await expect(columns(root)[0].querySelectorAll('.sl-rolling-number-strip > span').length).toBe(20)
  },
}

function Counter(props: Omit<RollingNumberProps, 'value'> & { initial: number }) {
  const { initial, ...rest } = props
  const [value, setValue] = useState(initial)
  return <Stack gap={12}>
    <RollingNumber value={value} locale="en-US" {...rest} style={{ fontSize: 28 }} />
    <Row>
      <Button onClick={() => setValue(current => current + 4)}>Add 4</Button>
      <Button onClick={() => setValue(current => current - 5)}>Subtract 5</Button>
    </Row>
  </Stack>
}

// A new value moves each column to its new digit: up when the number rises
// (98 → 102 rolls the units 8 → 9 → 0 → 1 → 2), down when it falls (102 → 97
// rolls 2 → 1 → 0 → 9 → 8 → 7). A new column opens; a vanished one closes and goes.
export const ValueChange: Story = {
  name: 'Value change',
  render: () => <Counter initial={98} />,
  play: async ({ canvasElement }) => {
    const root = number(canvasElement)
    const canvas = within(canvasElement)
    await waitFor(() => expect(root).toHaveAttribute('data-running'))
    await expect(digits(root)).toEqual([9, 8])

    await userEvent.click(canvas.getByRole('button', { name: 'Add 4' }))
    await expect(canvas.getByText('102')).toHaveClass('sl-sr')
    await expect(digits(root)).toEqual([1, 0, 2])
    await expect(shown(root)).toBe('102')
    const [hundreds, tens, units] = columns(root)
    // Units 8 → 12 on the doubled strip (the second 2), tens 9 → 10 (the second 0): both upward.
    await expect(rollOf(units)).toEqual([-40, -60])
    await expect(rollOf(tens)).toEqual([-45, -50])
    // The new hundreds column opens.
    await expect(hundreds.getAnimations().length).toBe(1)
    finishAll(root)

    await userEvent.click(canvas.getByRole('button', { name: 'Subtract 5' }))
    await expect(canvas.getByText('97')).toHaveClass('sl-sr')
    await expect(digits(root)).toEqual([9, 7])
    // Falling: units from the second 2 down to 7, tens from the second 0 down to 9.
    await expect(rollOf(columns(root)[1])).toEqual([-60, -35])
    await expect(rollOf(columns(root)[0])).toEqual([-50, -45])
    // The hundreds column stays, closing, until its exit ends; then it goes.
    await expect(root.querySelectorAll('.sl-rolling-number-digit[data-exiting]').length).toBe(1)
    finishAll(root)
    await waitFor(() => expect(root.querySelector('[data-exiting]')).toBeNull())
    await expect(shown(root)).toBe('97')
  },
}

// Anything Intl.NumberFormat writes, in the locale's own separators and digits.
export const FormatAndLocale: Story = {
  name: 'Format and locale',
  render: () => <Stack gap={8}>
    <RollingNumber data-testid="euro" value={1234.5} locale="de-DE" format={{ style: 'currency', currency: 'EUR' }} />
    <RollingNumber data-testid="percent" value={0.256} locale="en-US" format={{ style: 'percent', maximumFractionDigits: 1 }} />
    <RollingNumber data-testid="compact" value={1284000} locale="en-US" format={{ notation: 'compact' }} />
    <RollingNumber data-testid="arabic" value={2048} locale="ar-EG" />
  </Stack>,
  play: async ({ canvasElement }) => {
    const root = (id: string) => within(canvasElement).getByTestId(id)
    const euro = written(1234.5, 'de-DE', { style: 'currency', currency: 'EUR' })
    await expect(shown(root('euro'))).toBe(euro)
    await expect(root('euro').querySelector('.sl-sr')?.textContent).toBe(euro)
    await expect(digits(root('euro'))).toEqual([1, 2, 3, 4, 5, 0])
    await expect(shown(root('percent'))).toBe('25.6%')
    await expect(digits(root('percent'))).toEqual([2, 5, 6])
    await expect(shown(root('compact'))).toBe(written(1284000, 'en-US', { notation: 'compact' }))
    // Arabic-Indic digits roll on a strip of their own digits.
    const arabic = root('arabic')
    await expect(shown(arabic)).toBe(written(2048, 'ar-EG'))
    await expect(digits(arabic)).toEqual([2, 0, 4, 8])
    await expect(arabic.querySelector('.sl-rolling-number-strip > span')).toHaveTextContent('٠')
  },
}

// The sign is text before the columns; it fades out when the number turns positive.
export const Negative: Story = {
  render: () => <Counter initial={-3} format={{ minimumFractionDigits: 1 }} />,
  play: async ({ canvasElement }) => {
    const root = number(canvasElement)
    const canvas = within(canvasElement)
    await expect(shown(root)).toBe(written(-3, 'en-US', { minimumFractionDigits: 1 }))
    await expect(root.querySelector('.sl-rolling-number-symbol')).toHaveTextContent('-')
    await expect(digits(root)).toEqual([3, 0])
    await waitFor(() => expect(root).toHaveAttribute('data-running'))
    await userEvent.click(canvas.getByRole('button', { name: 'Add 4' }))
    await expect(canvas.getByText('1.0')).toHaveClass('sl-sr')
    await expect(digits(root)).toEqual([1, 0])
    finishAll(root)
    await waitFor(() => expect(root.querySelector('.sl-rolling-number-symbol')).toBeNull())
    await expect(shown(root)).toBe('1.0')
  },
}

// Under reduced motion the new value appears at once: no roll, no fade, nothing left behind.
export const ReducedMotion: Story = {
  name: 'Reduced motion',
  beforeEach: () => stubMedia({ [reducedMotion]: true }),
  render: () => <Counter initial={98} />,
  play: async ({ canvasElement }) => {
    const root = number(canvasElement)
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Add 4' }))
    await expect(digits(root)).toEqual([1, 0, 2])
    await expect(shown(root)).toBe('102')
    await expect(root.getAnimations({ subtree: true }).length).toBe(0)
    await expect(root.querySelector('[data-exiting]')).toBeNull()
    await expect(root).not.toHaveAttribute('data-running')
    await userEvent.click(canvas.getByRole('button', { name: 'Subtract 5' }))
    await expect(shown(root)).toBe('97')
    await expect(root.getAnimations({ subtree: true }).length).toBe(0)
    await expect(root.querySelector('[data-exiting]')).toBeNull()
  },
}

// In right-to-left text the digits still read left to right, most significant
// first, and a symbol keeps the side its locale writes it on.
export const RightToLeft: Story = {
  name: 'Right to left',
  render: () => <Slant dir="rtl"><Stack gap={8}>
    <RollingNumber data-testid="dollars" value={1234} locale="en-US" format={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }} />
    <RollingNumber data-testid="arabic" value={2048} locale="ar-EG" />
  </Stack></Slant>,
  play: async ({ canvasElement }) => {
    const left = (element: Element) => element.getBoundingClientRect().left
    const dollars = within(canvasElement).getByTestId('dollars')
    const dollarColumns = columns(dollars).map(left)
    await expect(dollarColumns).toEqual([...dollarColumns].sort((a, b) => a - b))
    const sign = dollars.querySelector('.sl-rolling-number-symbol')
    if (!sign) throw new Error('No currency symbol')
    await expect(left(sign)).toBeLessThan(dollarColumns[0])
    const arabicColumns = columns(within(canvasElement).getByTestId('arabic')).map(left)
    await expect(arabicColumns).toEqual([...arabicColumns].sort((a, b) => a - b))
  },
}

// The ref reaches the root span, and className and other attributes land on it.
const numberRef = createRef<HTMLSpanElement>()
export const Ref: Story = {
  render: args => <RollingNumber {...args} ref={numberRef} className="visitors" data-testid="visitors" aria-live="polite" />,
  play: async ({ canvasElement }) => {
    const root = within(canvasElement).getByTestId('visitors')
    await expect(numberRef.current).toBe(root)
    await expect(root).toHaveClass('sl-rolling-number', 'visitors')
    await expect(root).toHaveAttribute('aria-live', 'polite')
  },
}

export const DocsDemo = docsDemo('rolling-number')
