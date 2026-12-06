// The site's entry chunk imports this file (src/components/Markdown.tsx), so
// it imports only react, cx, Kbd and Separator, each from its own file: never
// '../internal', messages, CodeBlock or icons, which would pull Slant's root
// and its default strings into that chunk. So it holds no strings either.
import {
  Children, cloneElement, forwardRef, isValidElement, useEffect, useId, useRef, useState,
  type ComponentType, type HTMLAttributes, type JSX, type ReactElement, type ReactNode,
} from 'react'
import { cx } from '../cx'
import { Separator } from '../layout/Separator'
import { Kbd } from '../primitives/Kbd'

export type ProseProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * The type scale: `sm` for chat answers and side panels, `md` for body
   * text, `lg` for articles. Headings, spacing, code and tables follow it.
   */
  size?: 'sm' | 'md' | 'lg'
  /** Caps the line length near 70 characters, for long reading. */
  measure?: boolean
}

export type ProseCodeProps = {
  /** The fenced block's text, without its final line break. */
  code: string
  /** The fence's language (`ts` for a block opened with ```ts), when it names one. */
  language?: string
}

/**
 * An element map for any renderer with a `components` prop (react-markdown,
 * MDX): each tag's component takes the element's attributes, plus the
 * syntax-tree `node` react-markdown passes, which the map drops. Function
 * components (forwardRef and memo ones too), so the map is assignable to
 * react-markdown's `components` whatever type its `node` has.
 */
export type ProseComponents = { [Tag in keyof JSX.IntrinsicElements]?: (props: JSX.IntrinsicElements[Tag] & { node?: unknown }) => ReactNode }

// What a map component receives for its tag. The ref is left out of the type:
// renderers pass none, and React 19 sends one given in JSX through ...rest.
type ElementProps<Tag extends keyof JSX.IntrinsicElements> = Omit<JSX.IntrinsicElements[Tag], 'ref'> & { node?: unknown }

// Styles for rendered markdown or HTML. Slant ships no parser: put your
// renderer's output inside, with `proseComponents` as its element map, or
// write the elements yourself. The ref, className, style and other
// attributes go on the root <div>.
export const Prose = forwardRef<HTMLDivElement, ProseProps>(function Prose({ size = 'md', measure = false, className, ...rest }, ref) {
  return <div ref={ref} className={cx('sl-prose', className)} data-size={size} data-measure={measure ? '' : undefined} {...rest} />
})

// Whether an element scrolls sideways: measured after every render (its
// content may have changed) and whenever it or its first child resizes.
function useOverflows<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [overflows, setOverflows] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (element) setOverflows(element.scrollWidth > element.clientWidth)
  })
  useEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setOverflows(element.scrollWidth > element.clientWidth))
    observer.observe(element)
    if (element.firstElementChild) observer.observe(element.firstElementChild)
    return () => observer.disconnect()
  }, [])
  return [ref, overflows] as const
}

// The text of a node: a fence's code is a string, or spans once a plugin has highlighted it.
const textOf = (node: ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children)
  return ''
}

type CodeChild = ReactElement<HTMLAttributes<HTMLElement> & { node?: unknown }>

// A plain <pre>, left to right under RTL too, that takes focus while it
// scrolls sideways so the keyboard can scroll it.
function PlainPre({ className, children, ...rest }: HTMLAttributes<HTMLPreElement>) {
  const [ref, overflows] = useOverflows<HTMLPreElement>()
  return <pre ref={ref} tabIndex={overflows ? 0 : undefined} dir="ltr" {...rest} className={cx('sl-prose-pre', className)}>{children}</pre>
}

// A fenced block: the renderer's <pre> around one <code language-x>. With a
// code component, that renders the text and language; without, a plain pre
// keeps the code element (its class and any highlighted spans).
function createPre(Code: ComponentType<ProseCodeProps> | undefined) {
  return function ProsePre({ node: _node, children, ...rest }: ElementProps<'pre'>) {
    const only = Children.toArray(children)
    const code = only.length === 1 && isValidElement(only[0]) ? only[0] as CodeChild : undefined
    if (!code) return <PlainPre {...rest}>{children}</PlainPre>
    const { node: _codeNode, ...codeProps } = code.props
    if (!Code) return <PlainPre {...rest}><code {...codeProps} /></PlainPre>
    const language = /(?:^|\s)language-(\S+)/.exec(codeProps.className ?? '')?.[1]
    return <Code code={textOf(codeProps.children).replace(/\n$/, '')} language={language} />
  }
}

// Inline code. In a fenced block the pre reads this element's props and
// draws its own, so this is only ever inline.
function ProseInlineCode({ node: _node, className, ...rest }: ElementProps<'code'>) {
  return <code dir="ltr" {...rest} className={cx('sl-prose-code', className)} />
}

// A table in a wrapper that scrolls sideways, in the tab order only while it
// overflows. Then a caption, when the table has one, names it as a region.
function ProseTable({ node: _node, children, ...rest }: ElementProps<'table'>) {
  const [ref, overflows] = useOverflows<HTMLDivElement>()
  const id = useId()
  const items = Children.toArray(children)
  const caption = items.find((child): child is ReactElement<{ id?: string }> => isValidElement(child) && child.type === 'caption')
  const content = caption && !caption.props.id ? items.map(child => child === caption ? cloneElement(caption, { id }) : child) : children
  const named = overflows && caption !== undefined
  return <div ref={ref} className="sl-prose-table" tabIndex={overflows ? 0 : undefined}
    role={named ? 'region' : undefined} aria-labelledby={named ? caption.props.id ?? id : undefined}>
    <table {...rest}>{content}</table>
  </div>
}

// Opens a new tab without sending the page as the referrer.
function ProseLink({ node: _node, target, rel, children, ...rest }: ElementProps<'a'>) {
  const tokens = rel?.split(/\s+/).filter(Boolean) ?? []
  if (target === '_blank' && !tokens.includes('noreferrer')) tokens.push('noreferrer')
  return <a target={target} rel={tokens.length ? tokens.join(' ') : undefined} {...rest}>{children}</a>
}

function ProseImage({ node: _node, alt, ...rest }: ElementProps<'img'>) {
  return <img alt={alt} loading="lazy" decoding="async" {...rest} />
}

function ProseKbd({ node: _node, ...rest }: ElementProps<'kbd'>) {
  return <Kbd {...rest} />
}

// A thematic break a reader hears as a separator.
function ProseRule({ node: _node, className, ...rest }: ElementProps<'hr'>) {
  return <Separator decorative={false} {...(rest as HTMLAttributes<HTMLDivElement>)} className={cx('sl-prose-hr', className)} />
}

// What ends a task's text: the block after it, such as a nested list.
const block = /^(?:P|DIV|UL|OL|DL|PRE|BLOCKQUOTE|TABLE|FIGURE|DETAILS|H[1-6])$/

// A task list's box (`- [x]` in GFM): disabled, since the source decides it,
// and named by the text that follows it in its item, unless it has a name.
function ProseCheck({ className, ...rest }: Omit<JSX.IntrinsicElements['input'], 'ref'>) {
  const ref = useRef<HTMLInputElement>(null)
  const [name, setName] = useState<string>()
  useEffect(() => {
    let text = ''
    for (let next = ref.current?.nextSibling; next; next = next.nextSibling) {
      if (next instanceof HTMLElement && block.test(next.tagName)) break
      text += next.textContent ?? ''
    }
    setName(text.trim() || undefined)
  })
  return <input ref={ref} type="checkbox" aria-label={name} {...rest} className={cx('sl-prose-check', className)} disabled />
}

function ProseInput({ node: _node, ...rest }: ElementProps<'input'>) {
  return rest.type === 'checkbox' ? <ProseCheck {...rest} /> : <input {...rest} />
}

/**
 * Builds Prose's element map. Fenced code goes to `options.code` (with the
 * text and language), or to a plain `pre.sl-prose-pre` without it; inline
 * code is `code.sl-prose-code`; tables scroll in `div.sl-prose-table`; `kbd`
 * is Slant's Kbd; `hr` a Separator a reader hears; images load lazily; task
 * boxes are disabled and named; links opening a new tab get `rel="noreferrer"`.
 */
export function createProseComponents(options: { code?: ComponentType<ProseCodeProps> } = {}) {
  return {
    pre: createPre(options.code),
    code: ProseInlineCode,
    table: ProseTable,
    a: ProseLink,
    img: ProseImage,
    kbd: ProseKbd,
    hr: ProseRule,
    input: ProseInput,
  } satisfies ProseComponents
}
