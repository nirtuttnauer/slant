import type { CSSProperties } from 'react'
import tokens from '../../registry/shared/kit-tokens.json'

const grid = (min: number): CSSProperties => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`, gap: 12 })

export function KitThemes() {
  return <div style={{ ...grid(260), margin: '16px 0' }}>
    {Object.entries(tokens.themes).map(([id, theme]) => <section key={id} style={{ padding: 16, borderRadius: theme.radius.medium + 4, border: `1px solid ${theme.color['line-strong']}`, background: theme.color.bg, color: theme.color.text }}>
      <h4 style={{ margin: 0, fontSize: 15 }}>{theme.name} <span style={{ font: '11px var(--sl-font-mono)', color: theme.color.muted }}>{theme.scheme} · radius {theme.radius.small}/{theme.radius.medium}</span></h4>
      <ul style={{ ...grid(76), margin: '12px 0 0', padding: 0, listStyle: 'none', gap: 8 }}>
        {Object.entries(theme.color).map(([name, value]) => <li key={name}>
          <div style={{ height: 32, borderRadius: theme.radius.small, background: value, border: `1px solid ${theme.color['line-strong']}` }} />
          <code style={{ display: 'block', marginTop: 4, font: '10px/1.3 var(--sl-font-mono)' }}>{name}</code>
          <code style={{ font: '10px/1.3 var(--sl-font-mono)', color: theme.color.muted }}>{value}</code>
        </li>)}
      </ul>
    </section>)}
  </div>
}
