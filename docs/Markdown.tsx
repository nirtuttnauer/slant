import ReactMarkdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'

// A small Markdown renderer for the docs notes. The kit's docs ship as part of
// the TUTN site, which has its own richer Markdown component; this one keeps
// the kit self-contained.
export function Markdown({ text }: { text: string }) {
  return <ReactMarkdown remarkPlugins={[remarkBreaks]}>{text}</ReactMarkdown>
}