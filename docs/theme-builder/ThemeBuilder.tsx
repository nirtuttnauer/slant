import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Button, Card, CheckIcon, Chip, Input, Progress, Row, Segmented, Slant, Slider, Stack, Switch, Text, XIcon } from '@tutn/slant'
import { colorNames, type ColorName, type ContrastEntry, type ResolvedTheme } from '../../registry/shared/kit-tokens.lib.mjs'
import CodeView from '../CodeView'
import {
  builtInName, colourRoles, cssExport, fromHash, initialTheme, jsonExport, normalHex, pairLabel, presets, previewStyle, radiusFields, resolve,
  swiftExport, toHash, validId, validName, type BuilderTheme, type Scheme,
} from './model'

type Format = 'css' | 'json' | 'swift'
const schemes = [{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }] as const
const formats = [{ value: 'css', label: 'CSS' }, { value: 'json', label: 'kit-tokens.json' }, { value: 'swift', label: 'SwiftUI' }] as const
const formatNotes: Record<Format, string> = {
  css: 'Add it after Slant\'s stylesheet. Every Slant root mixes the -soft tints from these colours itself.',
  json: 'Paste it into "themes" in shared/kit-tokens.json and run npm run build:tokens to make it built-in.',
  swift: 'An extension with the same values for TUTNKit. A built-in theme gets this line in TUTNTheme.swift from the build.',
}

// The theme builder: start from a built-in theme or edit every colour, the
// scheme and the radii; real Slant components restyle live in a nested root,
// the build's contrast gate runs on every change, and the theme exports as
// CSS, a kit-tokens.json entry and SwiftUI. After an edit the URL hash carries
// the theme, so the link shares it.
export default function ThemeBuilder() {
  const id = useId()
  const [theme, setTheme] = useState<BuilderTheme>(() => (typeof location === 'undefined' ? null : fromHash(location.hash)) ?? initialTheme)
  const [idDraft, setIdDraft] = useState(theme.id)
  const [nameDraft, setNameDraft] = useState(theme.name)
  const [format, setFormat] = useState<Format>('css')
  const touched = useRef(false)
  const { resolved, report } = useMemo(() => resolve(theme), [theme])
  const update = (change: (current: BuilderTheme) => BuilderTheme) => { touched.current = true; setTheme(change) }

  // A theme link pasted into the address bar loads, like opening it.
  useEffect(() => {
    const follow = () => {
      const shared = fromHash(location.hash)
      if (!shared) return
      setTheme(shared)
      setIdDraft(shared.id)
      setNameDraft(shared.name)
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])
  // Debounced, because browsers limit how often replaceState may run.
  useEffect(() => {
    if (!touched.current) return
    const timer = window.setTimeout(() => history.replaceState(history.state, '', `${location.pathname}${location.search}#${toHash(theme)}`), 300)
    return () => clearTimeout(timer)
  }, [theme])

  const idOk = validId(idDraft)
  const nameOk = validName(nameDraft)
  const replaces = idOk ? builtInName(idDraft) : undefined
  const exported = useMemo(() => ({ css: cssExport(theme, resolved), json: jsonExport(theme), swift: swiftExport(resolved) }), [theme, resolved])
  const files: Record<Format, string> = { css: `${theme.id}.css`, json: 'shared/kit-tokens.json', swift: `TUTNTheme+${theme.id[0].toUpperCase()}${theme.id.slice(1)}.swift` }

  return <div className="tb">
    <div className="tb-layout">
      <div className="tb-controls">
        <fieldset className="tb-group">
          <Text as="legend" variant="label">Start from</Text>
          <Row gap={6}>
            {presets.map(preset => <Button key={preset.preset} size="sm" onClick={() => update(current => ({ ...current, scheme: preset.scheme, color: preset.color, radius: preset.radius }))}>
              <span className="tb-preset-swatch" style={{ background: `linear-gradient(135deg, ${preset.color.bg} 50%, ${preset.color.accent} 50%)` }} aria-hidden="true" />{preset.name}
            </Button>)}
          </Row>
          <Text variant="hint">A theme loads its scheme, colours and radii; the id and name stay yours.</Text>
        </fieldset>

        <fieldset className="tb-group">
          <Text as="legend" variant="label">Theme</Text>
          <div className="tb-fields">
            <div className="tb-field">
              <Text as="label" variant="hint" htmlFor={`${id}-id`}>Id</Text>
              <Input id={`${id}-id`} mono value={idDraft} invalid={!idOk} spellCheck={false} autoComplete="off" aria-describedby={`${id}-id-note`}
                onChange={event => {
                  const value = event.target.value
                  setIdDraft(value)
                  if (validId(value)) update(current => ({ ...current, id: value }))
                }} />
              <Text id={`${id}-id-note`} variant="hint" className={idOk ? undefined : 'tb-error'}>
                {!idOk ? 'Start with a lowercase letter, then letters and digits.' : replaces ? `Replaces the built-in ${replaces} theme.` : `data-theme="${idDraft}"`}
              </Text>
            </div>
            <div className="tb-field">
              <Text as="label" variant="hint" htmlFor={`${id}-name`}>Name</Text>
              <Input id={`${id}-name`} value={nameDraft} invalid={!nameOk} autoComplete="off" aria-describedby={`${id}-name-note`}
                onChange={event => {
                  const value = event.target.value
                  setNameDraft(value)
                  if (validName(value)) update(current => ({ ...current, name: value }))
                }} />
              <Text id={`${id}-name-note`} variant="hint" className={nameOk ? undefined : 'tb-error'}>
                {nameOk ? 'Shown in theme switchers.' : 'Letters, digits, spaces and hyphens, up to 40.'}
              </Text>
            </div>
          </div>
          <div className="tb-field">
            <Text as="span" variant="hint" id={`${id}-scheme`}>Scheme</Text>
            <Segmented label="Scheme" aria-labelledby={`${id}-scheme`} aria-describedby={`${id}-scheme-note`} options={schemes} value={theme.scheme}
              onValueChange={(scheme: Scheme) => update(current => ({ ...current, scheme }))} />
            <Text id={`${id}-scheme-note`} variant="hint">Sets color-scheme, for native controls and scrollbars, and the scheme's shadows.</Text>
          </div>
        </fieldset>

        <fieldset className="tb-group">
          <Text as="legend" variant="label">Colours</Text>
          <div className="tb-colours">
            {colorNames.map(name => <ColourField key={name} name={name} value={theme.color[name]}
              onChange={value => update(current => ({ ...current, color: { ...current.color, [name]: value } }))} />)}
          </div>
        </fieldset>

        <fieldset className="tb-group">
          <Text as="legend" variant="label">Corners</Text>
          <Stack gap={12}>
            {radiusFields.map(field => <Slider key={field.key} label={field.label} min={0} max={field.max} value={theme.radius[field.key]} format={value => `${value}px`}
              onValueChange={value => update(current => ({ ...current, radius: { ...current.radius, [field.key]: value } }))} />)}
          </Stack>
        </fieldset>
      </div>

      <section className="tb-side" aria-labelledby={`${id}-preview`}>
        <Text as="h3" variant="title" id={`${id}-preview`}>Preview</Text>
        <Summary report={report} />
        <Slant className="tb-preview" style={previewStyle(resolved)}>
          <Preview name={theme.name} />
        </Slant>
      </section>
    </div>

    <section className="tb-section" aria-labelledby={`${id}-gate`}>
      <Text as="h3" variant="title" id={`${id}-gate`}>Contrast gate</Text>
      <Text variant="hint">The {report.length} checks <code>npm run build:tokens</code> runs on every built-in theme, from the contrast map in <code>shared/kit-tokens.json</code>.</Text>
      <Gate report={report} resolved={resolved} />
    </section>

    <section className="tb-section" aria-labelledby={`${id}-export`}>
      <div className="tb-export-head">
        <Text as="h3" variant="title" id={`${id}-export`}>Export</Text>
        <Segmented size="sm" label="Export format" options={formats} value={format} onValueChange={setFormat} />
      </div>
      <Text variant="hint">{formatNotes[format]}</Text>
      <div className="tb-code"><CodeView key={format} code={{ react: exported[format] }} title={`${theme.name} theme`} file={files[format]} /></div>
    </section>
  </div>
}

// One colour: a native picker and a hex field that commits each valid value
// as you type, and says so when the text isn't a colour.
function ColourField({ name, value, onChange }: { name: ColorName; value: string; onChange: (value: string) => void }) {
  const id = useId()
  const [draft, setDraft] = useState(value)
  // A preset, a link or the picker moves the value; the text follows unless it already names that colour.
  useEffect(() => { setDraft(current => normalHex(current) === value ? current : value) }, [value])
  const valid = normalHex(draft) !== null
  return <div className="tb-colour">
    <label className="tb-colour-name" htmlFor={`${id}-hex`}><code>--sl-{name}</code>{' '}<span>{colourRoles[name]}</span></label>
    <input type="color" className="tb-swatch" value={value} onChange={event => onChange(event.target.value)} aria-label={`Pick the ${name} colour`} />
    <Input id={`${id}-hex`} mono value={draft} invalid={!valid} spellCheck={false} autoComplete="off" aria-describedby={valid ? undefined : `${id}-error`}
      onChange={event => {
        setDraft(event.target.value)
        const hex = normalHex(event.target.value)
        if (hex) onChange(hex)
      }} />
    {!valid && <Text id={`${id}-error`} variant="hint" className="tb-error">Use a hex colour, like #11151b.</Text>}
  </div>
}

// The gate's verdict in words, announced politely as it changes.
function Summary({ report }: { report: ContrastEntry[] }) {
  const failing = report.filter(entry => !entry.ok)
  const passed = `${report.length - failing.length} of ${report.length} checks pass`
  return <output className="tb-summary" aria-live="polite" data-failing={failing.length ? '' : undefined}>
    {failing.length ? <XIcon size={14} /> : <CheckIcon size={14} />}
    <span>{failing.length
      ? `${passed}. Too low: ${failing.map(entry => `${pairLabel(entry.pair)} (${entry.ratio}:1, needs ${entry.minimum}:1)`).join(', ')}.`
      : `${passed}.`}</span>
  </output>
}

// Every pair: a sample in its two colours, the ratio against the minimum, and
// the result in words. A line colour is drawn as what it is, a field's edge,
// rather than as text, since its minimum is the 3:1 for edges, not for words.
function Gate({ report, resolved }: { report: ContrastEntry[]; resolved: ResolvedTheme }) {
  const colour = (name: string) => (resolved.color as Record<string, string>)[name] ?? (resolved.derived as Record<string, string>)[name]
  return <ul className="tb-gate">
    {report.map(entry => {
      const [text, background] = entry.pair.split('/')
      const edge = text.startsWith('line-')
      return <li key={entry.pair} data-failing={entry.ok ? undefined : ''}>
        <span className="tb-sample" data-edge={edge ? '' : undefined} style={{ color: colour(text), background: colour(background) }} aria-hidden="true">{edge ? null : 'Aa'}</span>
        <span className="tb-pair"><code>{pairLabel(entry.pair)}</code><span>{entry.ratio.toFixed(2)}:1, needs {entry.minimum}:1</span></span>
        <span className="tb-result">{entry.ok ? <><CheckIcon size={13} />Passes</> : <><XIcon size={13} />Fails</>}</span>
      </li>
    })}
  </ul>
}

const ranges = [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }] as const

// Real components, in every variant and tone the theme colours.
function Preview({ name }: { name: string }) {
  const id = useId()
  const [sync, setSync] = useState(true)
  const [range, setRange] = useState<typeof ranges[number]['value']>('week')
  return <Stack gap={14}>
    <Card title={name} header={<Badge tone="accent" pixel>New</Badge>} elevation={1}
      footer={<><Button variant="ghost">Cancel</Button><Button variant="primary">Save</Button></>}>
      <Text variant="title">Quarterly report</Text>
      <Text muted>Twelve colours and three radii, applied as you edit.</Text>
    </Card>
    <Row>
      <Button variant="primary">Primary</Button>
      <Button>Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="primary" tone="danger">Delete</Button>
    </Row>
    <Row>
      <Badge>Neutral</Badge>
      <Badge tone="accent" pixel>Accent</Badge>
      <Badge tone="success">Success</Badge>
      <Badge tone="warning">Warning</Badge>
      <Badge tone="danger">Danger</Badge>
    </Row>
    <Row>
      <Chip tone="accent" indicator="pixel">Live</Chip>
      <Chip tone="success" indicator="check">Done</Chip>
      <Chip tone="warning" indicator="pixel">Review</Chip>
      <Chip tone="danger" indicator="pixel">Failed</Chip>
    </Row>
    <Row justify="between">
      <Row gap={10} wrap={false}>
        <Switch checked={sync} onCheckedChange={setSync} aria-labelledby={`${id}-sync`} />
        <Text as="span" id={`${id}-sync`}>Sync checkpoints</Text>
      </Row>
      <Segmented size="sm" label="Range" options={ranges} value={range} onValueChange={setRange} />
    </Row>
    <div className="tb-preview-fields">
      <Stack gap={6}>
        <Text as="label" variant="hint" htmlFor={`${id}-workspace`}>Workspace</Text>
        <Input id={`${id}-workspace`} defaultValue="aftur-web" />
      </Stack>
      <Stack gap={6}>
        <Text as="label" variant="hint" htmlFor={`${id}-email`}>Email</Text>
        <Input id={`${id}-email`} defaultValue="nir@" invalid aria-describedby={`${id}-email-error`} />
        <Text id={`${id}-email-error`} variant="hint" style={{ color: 'var(--sl-danger)' }}>Add the domain.</Text>
      </Stack>
    </div>
    <Progress value={64} label="Uploading checkpoints" />
    <Alert title="Update available">Version 2.4 is ready to install.</Alert>
    <Alert tone="success" title="Merged into main">42 tests passed.</Alert>
    <Alert tone="warning" title="Checkpoint is 3 days old">Save before handing off.</Alert>
    <Alert tone="danger" title="Upload failed">The file could not be sent.</Alert>
  </Stack>
}
