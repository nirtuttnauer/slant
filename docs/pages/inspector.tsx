import { useId, useState } from 'react'
import {
  Badge, Button, CodeIcon, GridIcon, Inspector, Input, PencilIcon, Row, Segmented, SettingsIcon, Slider, Stack, Switch, Text,
  type Tone,
} from '@tutn/slant'
import type { DocPage } from '../types'

type Page = 'node' | 'style' | 'layout' | 'script'
const kinds = [{ value: 'input', label: 'In' }, { value: 'step', label: 'Step' }, { value: 'output', label: 'Out' }] as const
const tones = [{ value: 'neutral', label: 'None' }, { value: 'accent', label: 'Accent' }, { value: 'success', label: 'Done' }] as const
const levels = [{ value: 'info', label: 'Info' }, { value: 'debug', label: 'Debug' }] as const
const sizes = [{ value: 'auto', label: 'Auto' }, { value: 'fixed', label: 'Fixed' }] as const
const origin = { x: '240', y: '120' }

// The inspector of a pipeline editor, showing the selected node: three pages
// of settings and a fourth that isn't available yet.
function Demo() {
  const id = useId()
  const [page, setPage] = useState<Page>('node')
  const [name, setName] = useState('Parse')
  const [kind, setKind] = useState<typeof kinds[number]['value']>('step')
  const [enabled, setEnabled] = useState(true)
  const [tone, setTone] = useState<Tone>('accent')
  const [position, setPosition] = useState(origin)
  const moved = position.x !== origin.x || position.y !== origin.y

  const pages = [
    { value: 'node' as const, label: 'Node', icon: <SettingsIcon />, content: <>
      <Inspector.Section title="Identity">
        <Inspector.Row title="Name" htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} value={name} onChange={event => setName(event.target.value)} />
        </Inspector.Row>
        <Inspector.Row title="Kind">
          <Segmented size="sm" options={kinds} value={kind} onValueChange={setKind} label="Kind" />
        </Inspector.Row>
        <Inspector.Row title="ID"><Text variant="mono" muted>node_{name.toLowerCase().replace(/\W+/g, '_') || 'untitled'}</Text></Inspector.Row>
      </Inspector.Section>
      <Inspector.Section title="Run" actions={<Switch size="sm" checked={enabled} onCheckedChange={setEnabled} aria-label="Run this step" />}>
        <Inspector.Row title="Retries" htmlFor={`${id}-retries`}>
          <Input id={`${id}-retries`} type="number" mono min={0} max={5} defaultValue={2} disabled={!enabled} />
        </Inspector.Row>
        <Inspector.Row title="Timeout" htmlFor={`${id}-timeout`} hint="Seconds before the step fails.">
          <Input id={`${id}-timeout`} type="number" mono min={1} defaultValue={30} disabled={!enabled} />
        </Inspector.Row>
      </Inspector.Section>
      <Inspector.Section title="Advanced" collapsible defaultOpen={false}>
        <Inspector.Row title="Cache results" htmlFor={`${id}-cache`}><Switch id={`${id}-cache`} size="sm" defaultChecked /></Inspector.Row>
        <Inspector.Row title="Log level"><Segmented size="sm" options={levels} defaultValue="info" label="Log level" /></Inspector.Row>
      </Inspector.Section>
    </> },
    { value: 'style' as const, label: 'Style', icon: <PencilIcon />, content: <>
      <Inspector.Section title="Appearance">
        <Inspector.Row title="Tone"><Segmented size="sm" options={tones} value={tone} onValueChange={setTone} label="Tone" /></Inspector.Row>
        <Slider label="Opacity" defaultValue={100} format={value => `${value}%`} />
      </Inspector.Section>
      <Inspector.Section title="Ports">
        <Inspector.Row title="Show ports" htmlFor={`${id}-ports`}><Switch id={`${id}-ports`} size="sm" defaultChecked /></Inspector.Row>
      </Inspector.Section>
    </> },
    { value: 'layout' as const, label: 'Layout', icon: <GridIcon />, content: <>
      <Inspector.Section title="Position"
        actions={<Button size="sm" variant="ghost" disabled={!moved} onClick={() => setPosition(origin)}>Reset</Button>}>
        <Inspector.Row title="X" htmlFor={`${id}-x`}>
          <Input id={`${id}-x`} type="number" mono value={position.x} onChange={event => setPosition({ ...position, x: event.target.value })} />
        </Inspector.Row>
        <Inspector.Row title="Y" htmlFor={`${id}-y`}>
          <Input id={`${id}-y`} type="number" mono value={position.y} onChange={event => setPosition({ ...position, y: event.target.value })} />
        </Inspector.Row>
      </Inspector.Section>
      <Inspector.Section title="Size">
        <Inspector.Row title="Width"><Segmented size="sm" options={sizes} defaultValue="auto" label="Width" /></Inspector.Row>
      </Inspector.Section>
    </> },
    { value: 'script' as const, label: 'Script', icon: <CodeIcon />, disabled: true, content: <Inspector.Section title="Script" /> },
  ]

  return <Stack gap={14}>
    <Inspector pages={pages} value={page} onValueChange={setPage} label="Node settings" style={{ maxInlineSize: 380, blockSize: 400 }} />
    <Row gap={8}>
      <Badge tone={tone} pixel>{name || 'Untitled'}</Badge>
      <Text variant="hint">{enabled ? 'Runs' : 'Skipped'} · {position.x}, {position.y} · the {page} page is open</Text>
    </Row>
    <Text variant="hint">Up and Down move along the rail and open each page; Home and End jump; the Script page is disabled, so the arrows pass over it.</Text>
  </Stack>
}

// Inspector: the settings panel beside an editor's canvas, built on vertical Tabs.
const page: DocPage = {
  Demo,
  usage: `import { GridIcon, Inspector, Input, PencilIcon, Segmented, SettingsIcon, Switch } from '@tutn/slant'

const pages = [
  { value: 'node', label: 'Node', icon: <SettingsIcon />, content: <>
    <Inspector.Section title="Identity">
      <Inspector.Row title="Name" htmlFor="node-name"><Input id="node-name" defaultValue="Parse" /></Inspector.Row>
      <Inspector.Row title="Kind"><Segmented size="sm" options={kinds} defaultValue="step" label="Kind" /></Inspector.Row>
    </Inspector.Section>
    <Inspector.Section title="Run" actions={<Switch size="sm" defaultChecked aria-label="Run this step" />}>
      <Inspector.Row title="Timeout" htmlFor="node-timeout" hint="Seconds before the step fails.">
        <Input id="node-timeout" type="number" mono defaultValue={30} />
      </Inspector.Row>
    </Inspector.Section>
    <Inspector.Section title="Advanced" collapsible defaultOpen={false}>…</Inspector.Section>
  </> },
  { value: 'style', label: 'Style', icon: <PencilIcon />, content: <StyleSections /> },
  { value: 'layout', label: 'Layout', icon: <GridIcon />, content: <LayoutSections />, title: 'Layout and size' },
] as const

// Uncontrolled: starts at defaultValue (the first enabled page when omitted).
<Inspector pages={pages} defaultValue="node" label="Node settings" />
// Controlled: you hold the open page.
<Inspector pages={pages} value={page} onValueChange={setPage} label="Node settings" />

// Give it the canvas's height and a long page scrolls inside it; plain drops
// the frame to fill a region of your own.
<Inspector pages={pages} variant="plain" style={{ blockSize: 480 }} />

// A section open or closed under your control.
<Inspector.Section title="Advanced" collapsible open={open} onOpenChange={setOpen}>…</Inspector.Section>`,
  components: ['Inspector'],
  props: [
    { name: 'Inspector.Section title', type: 'ReactNode', required: true, description: 'The section\'s title: a heading one level under the page title (4 outside an Inspector), and the toggle\'s text when collapsible.' },
    { name: 'Inspector.Section actions', type: 'ReactNode', description: 'Controls at the end of the title row, such as a Switch that turns the section on or a Reset button.' },
    { name: 'Inspector.Section collapsible', type: 'boolean', description: 'Puts a button with aria-expanded in the heading; the body is hidden while closed.' },
    { name: 'Inspector.Section open', type: 'boolean', description: 'Whether a collapsible section is open, when controlled.' },
    { name: 'Inspector.Section defaultOpen', type: 'boolean', default: 'true', description: 'Whether a collapsible section starts open, when uncontrolled.' },
    { name: 'Inspector.Section onOpenChange', type: '(open: boolean) => void', description: 'Called with the requested state when the title button is pressed.' },
    { name: 'Inspector.Row title', type: 'ReactNode', required: true, description: 'The setting\'s visible name, in the first column.' },
    { name: 'Inspector.Row htmlFor', type: 'string', description: 'The id of the control the title names: the title becomes a <label for>, which also names the control for screen readers.' },
    { name: 'Inspector.Row hint', type: 'ReactNode', description: 'A short note under the control, in muted small text.' },
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on each part\'s own element: the root (Tabs\' root div), the section\'s group div and the row\'s div.' },
  ],
  notes: <>
    <p>A page is <code>{'{ value, label, icon, content, title?, disabled? }'}</code>; the values type <code>value</code> and <code>onValueChange</code>. The rail is vertical <code>Tabs</code> underneath, so it keeps their keyboard: the rail is one stop in the tab order, Up and Down move along it and open each page as they go, Home and End jump to the first and last, and disabled pages are skipped. Tab goes on into the open page. A click on an icon opens its page.</p>
    <p>A screen reader hears the rail as a tab list named by <code>label</code> ("Inspector" by default), each icon as a tab named by its page's <code>label</code>, and the page as a tab panel with that name. The page title is a heading at <code>headingLevel</code> (3 by default) and each section title one level deeper, so the inspector sits in the page's outline; each section is a group named by its title. A collapsible section's title is a button that says whether it is expanded; Enter, Space or a click opens and closes it.</p>
    <p>Every page stays mounted, so an edited field keeps its value across a page switch. Give the inspector the height of the canvas beside it and a long page scrolls inside it, under its title. Put a page's content in <code>Inspector.Section</code>s: they carry the padding and the hairlines between them. In a row, a control keeps its own width in the second column and an Input fills it; a Slider, which brings its own label and readout, sits in a section on its own line.</p>
    <p>The selected icon sits on the selection pill while a bar slides down the rail's edge to it; the page rises in, and so does a section when it is opened. With reduced motion the bar, the page and the section appear in place.</p>
  </>,
}

export default page
