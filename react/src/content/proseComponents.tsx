import { forwardRef } from 'react'
// Straight from its file, not the chat index, so the groups never import each other.
import { CodeBlock } from '../chat/CodeBlock'
import { createProseComponents, type ProseCodeProps } from './Prose'

// A fenced block as Slant's CodeBlock: its language in the bar and picking
// the highlighting, and a copy button. The ref goes to the CodeBlock's root.
export const ProseCode = forwardRef<HTMLDivElement, ProseCodeProps>(function ProseCode({ code, language }, ref) {
  return <CodeBlock ref={ref} code={code} language={language} />
})

// Prose's element map with code fences drawn as CodeBlocks.
export const proseComponents = createProseComponents({ code: ProseCode })
