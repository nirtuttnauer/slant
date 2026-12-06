import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { CodeBlock } from '@tutn/slant'
import type { PieceCode } from '../types'

const languages = [
  { id: 'react', name: 'React' },
  { id: 'swift', name: 'SwiftUI' },
] as const
type Language = typeof languages[number]['id']

// The highlighting for the React tab's source, read from its file label: the
// extension (theme.css, App.tsx, kit-tokens.json), a terminal, or TSX for a
// piece or a package's usage. A label like "Claude Code" stays plain.
function highlighting(file: string | undefined) {
  if (!file || file.startsWith('@')) return 'tsx'
  if (file === 'Terminal') return 'bash'
  return /\.([a-z]+)$/i.exec(file)?.[1].toLowerCase()
}

// Source with a copy button and light highlighting, on Slant's CodeBlock. With
// a SwiftUI twin attached, React and SwiftUI tabs switch between the two;
// otherwise the bar shows only the file label (`file`, e.g. the package name).
// The root keeps the `code-view` class the site's styles and tests look for.
export default function CodeView({ code, title, file }: { code: PieceCode; title: string; file?: string }) {
  const id = useId()
  const available = languages.filter(item => code[item.id])
  const [language, setLanguage] = useState<Language>('react')
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const swiftSource = language === 'swift' ? code.swift : undefined
  const swift = swiftSource !== undefined
  const keys = (event: KeyboardEvent, index: number) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + available.length) % available.length
    setLanguage(available[next].id)
    tabs.current[next]?.focus()
  }
  const tabbed = available.length > 1
  const tablist = tabbed ? <div role="tablist" aria-label={`${title} source`}>
    {available.map((item, index) => <button type="button" key={item.id} ref={element => { tabs.current[index] = element }} role="tab" id={`${id}-${item.id}`}
      aria-selected={language === item.id} aria-controls={`${id}-panel`} tabIndex={language === item.id ? 0 : -1}
      onClick={() => setLanguage(item.id)} onKeyDown={event => keys(event, index)}>{item.name}</button>)}
  </div> : undefined
  return <CodeBlock className="code-view" code={swiftSource ?? code.react}
    language={swift ? 'swift' : highlighting(file)} title={swift ? `${code.swiftName ?? title}.swift` : (file ?? 'React · TSX')}
    header={tablist} copyable copyLabel={`Copy ${swift ? 'SwiftUI ' : tabbed ? 'React ' : ''}source`}
    preProps={{ id: `${id}-panel`, role: tabbed ? 'tabpanel' : undefined, 'aria-labelledby': tabbed ? `${id}-${language}` : undefined }} />
}
