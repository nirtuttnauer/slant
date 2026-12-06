import { useRef, useState, type KeyboardEvent } from 'react'
import { Badge, CheckCheckIcon, FolderIcon, GitBranchIcon, LayersIcon, Pixel, PlusIcon } from '@tutn/slant'

type Project = { name: string; short: string; tasks: number; review: number; repositories: string[] }
const start: Project[] = [
  { name: 'Aftur', short: 'AF', tasks: 6, review: 1, repositories: ['aftur-app', 'agent-kit'] },
  { name: 'Demo Studio', short: 'DS', tasks: 1, review: 0, repositories: [] },
]
const tools = [
  { label: 'Tasks', icon: CheckCheckIcon },
  { label: 'PRDs & plans', icon: FolderIcon },
  { label: 'GitHub activity', icon: GitBranchIcon },
  { label: 'Project memory', icon: LayersIcon },
]

// Aftur's navigation in two columns: a rail of projects (a radio group with
// one tab stop) beside the project's tools. Arrows move within either column.
export default function WorkspaceNav() {
  const [projects, setProjects] = useState(start)
  const [project, setProject] = useState(0)
  const [tool, setTool] = useState(0)
  const rail = useRef<(HTMLButtonElement | null)[]>([])
  const nav = useRef<(HTMLButtonElement | null)[]>([])
  const current = projects[project]

  const roving = (count: number, index: number, refs: typeof rail, select: (index: number) => void) => (event: KeyboardEvent) => {
    const next = event.key === 'ArrowDown' ? (index + 1) % count : event.key === 'ArrowUp' ? (index - 1 + count) % count
      : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : -1
    if (next < 0) return
    event.preventDefault()
    select(next)
    refs.current[next]?.focus()
  }
  const add = () => {
    const number = projects.length + 1
    setProjects([...projects, { name: `Project ${number}`, short: `P${number}`, tasks: 0, review: 0, repositories: [] }])
    setProject(projects.length)
  }

  return <div className="kw kw-window kw-nav" data-density="compact">
    <div className="kw-titlebar" aria-hidden="true"><span className="kw-lights"><i /><i /><i /></span><span>{current.name}</span></div>
    <div className="kw-rail">
      <span className="kw-brand" aria-hidden="true"><Pixel /></span>
      <div role="radiogroup" aria-label="Projects" className="kw-rail-group">
        {projects.map((item, index) => <button key={item.name} ref={element => { rail.current[index] = element }} type="button" role="radio"
          aria-checked={project === index} aria-label={item.name} tabIndex={project === index ? 0 : -1}
          onClick={() => { setProject(index); setTool(0) }} onKeyDown={roving(projects.length, index, rail, next => { setProject(next); setTool(0) })}>{item.short}</button>)}
      </div>
      <button type="button" className="kw-rail-add" aria-label="New project" disabled={projects.length >= 4} onClick={add}><PlusIcon size={16} /></button>
    </div>
    <div className="kw-side">
      <p className="kw-side-title">{current.name}</p>
      <p className="kw-side-meta">Local workspace · {current.repositories.length} {current.repositories.length === 1 ? 'repository' : 'repositories'}</p>
      <nav aria-label="Project tools" className="kw-nav-list">
        {tools.map(({ label, icon: Icon }, index) => <button key={label} ref={element => { nav.current[index] = element }} type="button" className="kw-item"
          data-selected={tool === index ? '' : undefined} aria-current={tool === index ? 'page' : undefined} tabIndex={tool === index ? 0 : -1}
          onClick={() => setTool(index)} onKeyDown={roving(tools.length, index, nav, setTool)}>
          <Icon size={16} aria-hidden="true" />{label}
          {index === 0 && <span className="kw-count">{current.tasks}</span>}
        </button>)}
      </nav>
      <p className="kw-group-label">Repositories</p>
      {current.repositories.length > 0
        ? <ul className="kw-repos">{current.repositories.map(name => <li key={name}><FolderIcon size={14} />{name}</li>)}</ul>
        : <p className="kw-side-meta">None connected yet.</p>}
    </div>
    <p className="kw-nav-foot" role="status">{current.name} / {tools[tool].label}{current.review > 0 && <Badge tone="warning">{current.review} to review</Badge>}</p>
  </div>
}
