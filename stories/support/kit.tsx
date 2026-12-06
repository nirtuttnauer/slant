import { kitCategory, kitName, swiftFile } from '../../registry/shared/kit.mjs'
import { kitItems } from '../../docs/registry'
import { useStoryGlobals } from './globals'

const itemFor = (id: string) => {
  const item = kitItems.find(candidate => candidate.entry.id === id)
  if (!item) throw new Error(`${kitName} has no piece "${id}".`)
  return item
}

// One kit piece on the stage the piece pages use: a card on the kit's
// background, in the theme chosen in the toolbar.
export function KitPiece({ id }: { id: string }) {
  const { kitTheme } = useStoryGlobals()
  const Piece = itemFor(id).piece?.Component
  return <div className="slant kit-page-stage" data-theme={kitTheme}>
    <section className="kit-card tall" aria-label={itemFor(id).entry.title}>{Piece && <Piece />}</section>
  </div>
}

// The registry's notes for a piece (shared/kit.mjs), as the story's description
// in Docs: what it is, how to use it, its keys, its accessibility promises,
// and where the source lives.
export function kitDocs(id: string) {
  const { entry } = itemFor(id)
  const lines = [entry.description, '', '**Usage**', ...entry.usage.map(note => `- ${note}`)]
  if (entry.keyboard.length) lines.push('', '**Keyboard**', '', '| Keys | Does |', '| --- | --- |', ...entry.keyboard.map(key => `| \`${key.keys}\` | ${key.does} |`))
  lines.push('', '**Accessibility**', ...entry.a11y.map(note => `- ${note}`))
  lines.push('', `Source: \`${kitCategory(entry).directory}\` · SwiftUI twin: \`${swiftFile(entry).replace('swift/TUTNKit/Sources/TUTNKit/', '')}\` · since ${entry.since} · page on the site: \`/lab/${entry.slug}\``)
  return { docs: { description: { story: lines.join('\n') } } }
}
