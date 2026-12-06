import source from '../../registry/shared/kit-tokens.json'
import type { DocPage } from '../types'

type ThemeTokens = { name: string; scheme: string; color: Record<string, string>; radius: { small: number; medium: number; large: number } }
type Scale = typeof source.scale
const themes = Object.entries(source.themes as Record<string, ThemeTokens>)
const scale: Scale = source.scale
// Keyed by colour scheme; the JSON's `_note` key is never read.
const shadows = source.shadow as unknown as Record<string, { color: string; opacity: Record<string, number> }>

const colours: [string, string][] = [
  ['bg', 'Page background, inputs, the command bar, loader stages'],
  ['surface', 'Cards and menus'],
  ['surface-2', 'Secondary buttons, selected tabs and options, tracks'],
  ['line', 'Hairlines and dividers'],
  ['line-strong', 'Borders of controls'],
  ['text', 'Text'],
  ['muted', 'Secondary text, hints, labels'],
  ['accent', 'Primary buttons, selection, the slanted pixel'],
  ['accent-text', 'Text on an accent, success, warning or danger fill'],
  ['success', 'Done states'],
  ['warning', 'Attention states'],
  ['danger', 'Errors, failures and destructive actions'],
]
const softTones = ['accent', 'success', 'warning', 'danger']
const fixed: [string, string, string][] = [
  ...softTones.map((tone): [string, string, string] => [`--sl-${tone}-soft`, `color-mix(${tone} ${scale['soft-mix']}%, surface)`,
    tone === 'accent' ? 'Tinted backgrounds: accent badges, chosen plans, ranges' : `A ${tone} tint behind text in --sl-text`]),
  ['--sl-line-field', `color-mix(muted ${scale['field-mix']}%, line-strong)`, 'The edge of text fields: Input, Textarea, Select, TagInput, TimeField, InputGroup, ShortcutRecorder, PromptInput and MarkdownEditor. It holds 3:1 on bg, surface and surface-2'],
  ['--sl-tone, --sl-tone-soft, --sl-tone-text', 'from data-tone', 'The colour, tint and on-fill text of the element\'s tone; components read these instead of a rule per tone'],
  ['--sl-radius-full', `${scale['radius-full']}px`, 'Pills and round marks'],
  ['--sl-focus-ring', `${scale.focus.width}px solid accent, ${scale.focus.offset}px offset`, 'The keyboard focus outline on every Slant control'],
  ['--sl-disabled-opacity', String(scale['disabled-opacity']), 'Disabled and loading controls'],
  ['--sl-font-sans', 'system-ui, …', 'Body text (the site sets Inter here)'],
  ['--sl-font-mono', 'ui-monospace, …', 'Labels, numbers, code'],
  ['--sl-slant', 'skewX(9deg)', 'The slanted pixel\'s transform, matching the TUTN logo'],
]

const entries = (values: Record<string, unknown>) => Object.entries(values).filter(([key]) => !key.startsWith('_'))
const scales: { title: string; prefix: string; values: Record<string, number | string>; unit: string; drives: string }[] = [
  { title: 'Space', prefix: 'space', values: scale.space, unit: 'px', drives: 'Gaps and padding' },
  { title: 'Font size', prefix: 'font-size', values: scale['font-size'], unit: 'px', drives: 'Labels (xs) up to stat values (2xl)' },
  { title: 'Duration', prefix: 'duration', values: scale.duration, unit: 'ms', drives: 'Presses and hovers (fast) up to draws and grows (slower)' },
  { title: 'Easing', prefix: 'ease', values: scale.ease, unit: '', drives: 'out for entrances and indicators, in-out for moves' },
  { title: 'Layer', prefix: 'z', values: scale.z, unit: '', drives: 'z-index of menus, sticky bars, overlays, dialogs, toasts and tooltips' },
]

// Every colour token as a live swatch; switch the theme above to watch them change.
function Demo() {
  return <div className="docs-tokens">
    {[...colours.map(([name]) => name), ...softTones.map(tone => `${tone}-soft`), 'line-field'].map(name => <div key={name} className="docs-token">
      <span className="docs-token-swatch" style={{ background: `var(--sl-${name})` }} aria-hidden="true" />
      <code>--sl-{name}</code>
    </div>)}
  </div>
}

const Chip = ({ value }: { value: string }) => <><span className="kit-token-chip" style={{ background: value }} aria-hidden="true" /><code>{value}</code></>

// Tokens: every variable, what it drives, and its value in each theme, read
// from shared/kit-tokens.json, the file the CSS and the Swift theme are
// generated from.
const page: DocPage = {
  Demo,
  usage: `/* Your own component can read the same tokens, so it follows the theme. */
.my-card {
  padding: var(--sl-space-lg);
  background: var(--sl-surface);
  border: 1px solid var(--sl-line);
  border-radius: var(--sl-radius);
  box-shadow: var(--sl-shadow-sm);
  color: var(--sl-text);
  font: var(--sl-font-size-md)/1.5 var(--sl-font-sans);
  transition: border-color var(--sl-duration-base) var(--sl-ease-out);
}
.my-card button { min-height: var(--sl-control-md); }
.my-card .pixel { background: var(--sl-accent); transform: var(--sl-slant); }`,
  usageFile: 'my-card.css',
  notes: <>
    <p>The values come from <code>shared/kit-tokens.json</code>, the one source the stylesheet, the <code>themes</code> list and TUTNKit's <code>TUTNTheme</code> are generated from. A contrast gate keeps text, muted text, state colours, primary buttons and text on the tinted backgrounds at 4.5:1 in every theme. The same values are served as <a href="/kit/tokens.json">tokens.json</a>. See <a href="/lab/slant/docs/theming">Theming</a> for switching themes and adding your own.</p>
    <h3>Theme tokens</h3>
    <div className="docs-twins-wrap" role="region" aria-label="Every theme token in every theme" tabIndex={0}><table className="docs-twins docs-token-table">
      <thead><tr><th>Token</th>{themes.map(([id, theme]) => <th key={id}>{theme.name}</th>)}<th>Drives</th></tr></thead>
      <tbody>
        {colours.map(([name, drives]) => <tr key={name}>
          <td><code>--sl-{name}</code></td>
          {themes.map(([id, theme]) => <td key={id}><Chip value={theme.color[name]} /></td>)}
          <td>{drives}</td>
        </tr>)}
        <tr><td><code>--sl-radius-small</code></td>{themes.map(([id, theme]) => <td key={id}><code>{theme.radius.small}px</code></td>)}<td>Buttons, badges, inputs and other small corners</td></tr>
        <tr><td><code>--sl-radius</code></td>{themes.map(([id, theme]) => <td key={id}><code>{theme.radius.medium}px</code></td>)}<td>Cards, bubbles and other large corners</td></tr>
        <tr><td><code>--sl-radius-large</code></td>{themes.map(([id, theme]) => <td key={id}><code>{theme.radius.large}px</code></td>)}<td>Sheets and dialogs</td></tr>
        {['sm', 'md', 'lg'].map(step => <tr key={step}>
          <td><code>--sl-shadow-{step}</code></td>
          {themes.map(([id, theme]) => <td key={id}><code>{Math.round(shadows[theme.scheme].opacity[step] * 100)}% {shadows[theme.scheme].color}</code></td>)}
          <td>{step === 'sm' ? 'Raised controls and cards' : step === 'md' ? 'Menus and popovers' : 'Dialogs'}</td>
        </tr>)}
        <tr><td><code>color-scheme</code></td>{themes.map(([id, theme]) => <td key={id}><code>{theme.scheme}</code></td>)}<td>Native scrollbars and form controls</td></tr>
      </tbody>
    </table></div>
    <h3>Control heights</h3>
    <p>Buttons, inputs, segmented controls and chips take their height from <code>--sl-control-sm</code>, <code>-md</code> and <code>-lg</code>. A root's <code>density</code>, or <code>data-density</code> on any element inside one, moves the whole scale.</p>
    <div className="docs-twins-wrap" role="region" aria-label="Control heights per density" tabIndex={0}><table className="docs-twins docs-token-table">
      <thead><tr><th>Density</th><th><code>--sl-control-sm</code></th><th><code>--sl-control-md</code></th><th><code>--sl-control-lg</code></th></tr></thead>
      <tbody>{entries(scale.control).map(([density, heights]) => <tr key={density}>
        <td><code>{density}</code>{density === 'regular' ? ' (default)' : ''}</td>
        {(['sm', 'md', 'lg'] as const).map(step => <td key={step}><code>{(heights as Record<string, number>)[step]}px</code></td>)}
      </tr>)}</tbody>
    </table></div>
    <h3>Scales</h3>
    <div className="docs-twins-wrap" role="region" aria-label="Every scale token" tabIndex={0}><table className="docs-twins docs-token-table">
      <thead><tr><th>Token</th><th>Value</th><th>Drives</th></tr></thead>
      <tbody>{scales.flatMap(({ prefix, values, unit, drives }) => entries(values).map(([step, value], index) => <tr key={`${prefix}-${step}`}>
        <td><code>--sl-{prefix}-{step}</code></td><td><code>{String(value)}{unit}</code></td><td>{index === 0 ? drives : ''}</td>
      </tr>))}</tbody>
    </table></div>
    <h3>Everything else</h3>
    <div className="docs-twins-wrap" role="region" aria-label="Derived and fixed tokens" tabIndex={0}><table className="docs-twins docs-token-table">
      <thead><tr><th>Token</th><th>Value</th><th>Drives</th></tr></thead>
      <tbody>{fixed.map(([name, value, drives]) => <tr key={name}><td><code>{name}</code></td><td><code>{value}</code></td><td>{drives}</td></tr>)}</tbody>
    </table></div>
  </>,
}

export default page
