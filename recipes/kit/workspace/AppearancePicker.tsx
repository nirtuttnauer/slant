import { useEffect, useId, useRef, useState } from 'react'
import { Badge, Button, CheckIcon, ChevronDownIcon, Slant, Text, ThemeSelector } from '@tutn/slant'
import { defaultKitTheme, isKitTheme, kitThemes, type KitTheme } from '../../../docs/theme'
import { StatusMark } from './parts'

const densities = ['Standard', 'Comfortable'] as const
type Density = typeof densities[number]

// Aftur's appearance settings: preview a theme, then use it. The preview is a
// nested Slant root, so it paints with the previewed theme's own tokens; the
// density changes the control scale the same way a toolkit style's metrics do,
// through Slant's own densities: Standard is compact (32px controls),
// Comfortable is comfortable (40px).
export default function AppearancePicker() {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const touched = useRef(false)
  const [pending, setPending] = useState<KitTheme>(defaultKitTheme)
  const [density, setDensity] = useState<Density>('Standard')
  const [applied, setApplied] = useState<{ theme: KitTheme; density: Density } | null>(null)
  const name = (theme: KitTheme) => kitThemes.find(item => item.id === theme)?.name
  const unchanged = applied?.theme === pending && applied.density === density

  // Follow the theme the page is showing until a theme is chosen here.
  useEffect(() => {
    const scope = root.current?.closest<HTMLElement>('.slant')
    if (!scope) return
    const follow = () => {
      const current = scope.dataset.theme
      if (!touched.current && isKitTheme(current)) setPending(current)
    }
    follow()
    const observer = new MutationObserver(follow)
    observer.observe(scope, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  return <div ref={root} className="kw kw-appearance" data-density={density === 'Comfortable' ? 'comfortable' : 'compact'}>
    <div className="kw-appearance-themes">
      <Text variant="label" id={`${id}-themes`}>Workspace theme</Text>
      <ThemeSelector value={pending} onValueChange={theme => { touched.current = true; setPending(theme) }} aria-labelledby={`${id}-themes`} />
    </div>

    <Slant theme={pending} className="kw-preview" aria-label={`${name(pending)} preview`} role="group">
      <div className="kw-preview-row"><StatusMark status="In review" /><span className="kw-row-name">Persist agent checkpoints</span><Badge tone="accent" aria-hidden="true">In review</Badge></div>
      <div className="kw-preview-row spread"><span className="kw-id">TASK-24</span><Button asChild variant="primary" size="sm"><span aria-hidden="true">Copy prompt</span></Button></div>
    </Slant>

    <div className="kw-appearance-foot">
      <label className="kw-labeled">Text and density
        <span className="kw-combo">
          <select value={density} onChange={event => setDensity(event.target.value as Density)}>{densities.map(item => <option key={item}>{item}</option>)}</select>
          <ChevronDownIcon size={13} />
        </span>
      </label>
      <Button variant="primary" disabled={unchanged} onClick={() => setApplied({ theme: pending, density })}>Use</Button>
    </div>
    <p className="kw-hint" role="status">{applied ? <><CheckIcon size={13} />In use: {name(applied.theme)} · {applied.density}</> : 'Preview a theme, then use it for your workspace.'}</p>
  </div>
}
