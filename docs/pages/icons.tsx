import { useEffect, useRef, useState } from 'react'
import * as slant from '@tutn/slant'
import { Input, Row, Segmented, Stack, Text, VisuallyHidden, type IconComponent } from '@tutn/slant'
import swiftIcons from '../../swift/TUTNKit/Sources/TUTNKit/Icons/SlantIcon.swift?raw'
import type { DocPage } from '../types'

// Every icon the package exports, A to Z (sorted here: Vite's dev SSR keeps
// source order, so the namespace alone would not hydrate), and the SF Symbol
// TUTNKit's SlantIcon draws for each, read from its cases.
const icons = Object.entries(slant)
  .filter((entry): entry is [string, IconComponent] => entry[0].endsWith('Icon') && typeof entry[1] === 'function')
  .sort(([a], [b]) => a.localeCompare(b))
const symbols = new Map([...swiftIcons.matchAll(/case (\w+) = "([^"]+)"/g)].map(([, name, symbol]) => [name, symbol]))
const swiftName = (name: string) => name[0].toLowerCase() + name.slice(1, -'Icon'.length)

const sizes = [{ value: '16', label: '16' }, { value: '20', label: '20' }, { value: '24', label: '24' }] as const
const styles = [{ value: 'slanted', label: 'Slanted' }, { value: 'upright', label: 'Upright' }] as const

// The pack as a grid: filter by name, pick a size and a style, click to copy the export name.
function Demo() {
  const [query, setQuery] = useState('')
  const [size, setSize] = useState<typeof sizes[number]['value']>('20')
  const [style, setStyle] = useState<typeof styles[number]['value']>('slanted')
  const [copied, setCopied] = useState('')
  const timer = useRef<number>()
  useEffect(() => () => clearTimeout(timer.current), [])
  const term = query.trim().toLowerCase()
  const shown = icons.filter(([name]) => name.toLowerCase().includes(term))
  const copy = async (name: string) => {
    try { await navigator.clipboard.writeText(name) } catch { return }
    setCopied(name)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(''), 1600)
  }
  return <Stack gap={14} className="docs-icons-demo">
    <Row gap={10}>
      <Input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Filter icons" aria-label="Filter icons" className="docs-icons-filter" />
      <Segmented size="sm" options={sizes} value={size} onValueChange={setSize} label="Icon size" />
      <Segmented size="sm" options={styles} value={style} onValueChange={setStyle} label="Icon style" />
    </Row>
    <Text variant="hint" role="status">{copied ? `Copied ${copied}` : `${shown.length} of ${icons.length} icons · click one to copy its name`}</Text>
    {shown.length
      ? <ul className="docs-icons">
        {shown.map(([name, Icon]) => <li key={name}>
          {/* Named by its text, "Copy ArrowDownIcon", so the visible name is part of it. */}
          <button type="button" data-copied={copied === name || undefined} onClick={() => copy(name)}>
            <Icon size={Number(size)} upright={style === 'upright'} />
            <span className="docs-icon-name"><VisuallyHidden>Copy </VisuallyHidden>{name.slice(0, -'Icon'.length)}<VisuallyHidden>Icon</VisuallyHidden></span>
          </button>
        </li>)}
      </ul>
      : <Text muted>No icon matches “{query.trim()}”.</Text>}
  </Stack>
}

// Icons: the pack, how to size and label an icon, and its SwiftUI twin.
const page: DocPage = {
  Demo,
  usage: `import { Button, CheckIcon, CircleAlertIcon, SearchIcon, TrashIcon } from '@tutn/slant'

// 16px and decorative by default: the text beside it carries the meaning.
<Button><CheckIcon />Approve</Button>

// An icon-only control names the control, not the icon.
<Button icon aria-label="Delete"><TrashIcon /></Button>

// An icon that means something on its own gets a label.
<CircleAlertIcon label="Failed" style={{ color: 'var(--sl-danger)' }} />

// size takes pixels or any CSS length; '1em' follows the text.
<SearchIcon size="1em" strokeWidth={1.5} />

// Icons lean back 9° like the slanted pixel; upright draws one straight.
<SearchIcon upright />`,
  props: [
    { name: 'size', type: 'number | string', default: '16', description: "Width and height, in pixels or any CSS length ('1em' follows the font size)." },
    { name: 'label', type: 'string', description: 'Announced to screen readers (role="img"); omitted, the icon is aria-hidden.' },
    { name: 'upright', type: 'boolean', default: 'false', description: 'Draws the icon straight, without the 9° lean.' },
    { name: 'strokeWidth', type: 'number', default: '2', description: 'Line weight in grid units; 1.5 reads lighter at 20px and up.' },
    { name: '…rest', type: 'SVGAttributes<SVGSVGElement>', description: 'className, style and other attributes go on the svg.' },
  ],
  notes: <>
    <p>Every icon is a line drawing on the same 24-unit grid with a round 2-unit stroke, leaning back 9° about its centre like the slanted pixel (<code>--sl-slant</code>). Pass <code>upright</code> for the straight drawing, for example beside upright type in dense tables. The lean is part of the drawing, so a transform you put on an icon, such as a rotated chevron, still applies on top of it. Icons are coloured by <code>currentColor</code>, so each takes the colour of the text around it. Each one is its own export, so a bundle carries only the icons it imports, and each ends in <code>Icon</code> so <code>MenuIcon</code> never shadows the <code>Menu</code> component. The shapes are drawn after <a href="https://lucide.dev">Lucide</a> (ISC), and Slant's own components use the same set.</p>
    <p>In SwiftUI, TUTNKit's <code>SlantIcon</code> has a case for every icon under the same name. Each case is a view that draws the SF Symbol carrying its meaning, leaned back by the same 9°, so it follows Dynamic Type and font weight: <code>SlantIcon.search.font(.body)</code>. <code>SlantIcon.search.upright</code> is the plain symbol as an <code>Image</code>, and <code>.tutnSlanted()</code> leans any other view. A test keeps the two lists in step.</p>
    <div className="docs-twins-wrap docs-icon-twins" role="region" aria-label="Icons in React and SwiftUI" tabIndex={0}><table className="docs-twins">
      <thead><tr><th>React</th><th>SwiftUI</th><th>SF Symbol</th></tr></thead>
      <tbody>
        {icons.map(([name]) => <tr key={name}>
          <td><code>{name}</code></td>
          <td><code>.{swiftName(name)}</code></td>
          <td><code>{symbols.get(swiftName(name)) ?? '—'}</code></td>
        </tr>)}
      </tbody>
    </table></div>
  </>,
}

export default page
