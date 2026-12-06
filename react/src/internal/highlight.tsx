// The light highlighter behind CodeBlock and DiffView: a small deterministic
// tokenizer per language, so the server and the browser render the same
// markup. ts, tsx, js, jsx, swift, css, json, html, bash and sh are
// highlighted; anything else is one plain run.
export type CodeToken = 'comment' | 'string' | 'keyword' | 'attribute' | 'number'
export type CodeSegment = { text: string; token?: CodeToken }

// One kind of token, as a regular expression source with no capturing groups.
// A `word` rule is a keyword only when its text is in the grammar's set. A
// `lead` is matched text left plain before the token, such as the `<` of a tag.
type Rule = { token: CodeToken | 'word'; pattern: string; lead?: RegExp }
type Grammar = { rules: Rule[]; regex: RegExp; keywords: Set<string> }

function grammar(rules: Rule[], keywords = '') {
  return { rules, regex: new RegExp(rules.map(rule => `(${rule.pattern})`).join('|'), 'gm'), keywords: new Set(keywords.split(' ')) }
}

const blockComment = String.raw`\/\*[\s\S]*?\*\/`
const lineComment = String.raw`\/\/.*$`
const doubleQuoted = String.raw`"(?:[^"\\\n]|\\.)*"`
const number = String.raw`\b\d+(?:\.\d+)?\b`

// TypeScript and JavaScript, with JSX: comments, strings and template
// literals, decorators and private names, keywords, numbers.
const script = grammar([
  { token: 'comment', pattern: `${lineComment}|${blockComment}` },
  { token: 'string', pattern: String.raw`${doubleQuoted}|'(?:[^'\\\n]|\\.)*'|` + '`(?:[^`\\\\]|\\\\.)*`' },
  { token: 'attribute', pattern: String.raw`[@#][A-Za-z_]\w*` },
  { token: 'word', pattern: String.raw`\b[A-Za-z_$][\w$]*` },
  { token: 'number', pattern: number },
], 'abstract any as async await boolean break case catch class const constructor continue debugger declare default delete do else enum ' +
  'export extends false finally for from function if implements import in infer instanceof interface keyof let namespace never new null ' +
  'number object of private protected public readonly return satisfies static string super switch symbol this throw true try type ' +
  'typeof undefined unknown var void while yield')

// Swift: the same shapes, with multi-line strings, attributes (@State) and
// directives (#if, #Preview).
const swift = grammar([
  { token: 'comment', pattern: `${lineComment}|${blockComment}` },
  { token: 'string', pattern: `"""[\\s\\S]*?"""|${doubleQuoted}` },
  { token: 'attribute', pattern: String.raw`[@#][A-Za-z_]\w*` },
  { token: 'word', pattern: String.raw`\b[A-Za-z_]\w*` },
  { token: 'number', pattern: number },
], 'actor any as associatedtype async await break case catch class continue default defer deinit do else enum extension fallthrough ' +
  'false fileprivate final for func guard if import in indirect init inout internal is lazy let mutating nil nonisolated open operator ' +
  'override private protocol public repeat rethrows return self Self some static struct subscript super switch throw throws true try ' +
  'typealias var weak where while')

// CSS: at-rules and !important as keywords, property names as attributes
// (a name, a colon and a space, so `a:hover` stays a selector), colours and
// lengths as numbers. Other names (selectors, var(--sl-space-2xs)) are
// matched whole and left plain, so a digit inside one is never a number.
const css = grammar([
  { token: 'comment', pattern: blockComment },
  { token: 'string', pattern: String.raw`${doubleQuoted}|'(?:[^'\\\n]|\\.)*'` },
  { token: 'keyword', pattern: String.raw`@[\w-]+|!important\b` },
  { token: 'attribute', pattern: String.raw`-*[A-Za-z_][\w-]*(?=\s*:\s)` },
  { token: 'word', pattern: String.raw`-*[A-Za-z_][\w-]*` },
  { token: 'number', pattern: String.raw`#[\dA-Fa-f]{3,8}\b|-?\d*\.?\d+(?:%|[A-Za-z]+)?` },
])

// JSON: keys as attributes, values as strings, true, false and null as keywords.
const json = grammar([
  { token: 'comment', pattern: `${lineComment}|${blockComment}` },
  { token: 'attribute', pattern: String.raw`${doubleQuoted}(?=\s*:)` },
  { token: 'string', pattern: doubleQuoted },
  { token: 'word', pattern: String.raw`\b[a-z]+` },
  { token: 'number', pattern: String.raw`-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b` },
], 'true false null')

// HTML and XML: tag names as keywords, attribute names and quoted values,
// comments, entities as numbers. Quotes count only after an `=`, so an
// apostrophe in the text stays text.
const markup = grammar([
  { token: 'comment', pattern: '<!--[\\s\\S]*?-->' },
  { token: 'keyword', pattern: String.raw`<[!/]?[A-Za-z][\w:.-]*`, lead: /^<[!/]?/ },
  { token: 'string', pattern: String.raw`=\s*(?:"[^"]*"|'[^']*')`, lead: /^=\s*/ },
  { token: 'attribute', pattern: String.raw`[A-Za-z_:@][\w:.-]*(?=\s*=)` },
  { token: 'number', pattern: String.raw`&#?\w+;` },
])

// Shell: the command at the start of a line (after an optional `$ ` prompt)
// or after `&&`, `||`, `|` or `;`, and the shell's own keywords; flags and
// variables as attributes; `#` comments.
const shell = grammar([
  { token: 'comment', pattern: String.raw`(?:^|[ \t])#.*$`, lead: /^[ \t]+/ },
  { token: 'string', pattern: String.raw`"(?:[^"\\]|\\.)*"|'[^']*'` },
  { token: 'keyword', pattern: String.raw`(?:^|&&|\|\||[|;])[ \t]*(?:\$[ \t]+)?[A-Za-z_][\w.-]*`, lead: /^(?:&&|\|\||[|;])?[ \t]*(?:\$[ \t]+)?/ },
  { token: 'attribute', pattern: String.raw`\B--?[A-Za-z][\w-]*|\$\{[^}\n]*\}|\$[A-Za-z_]\w*|\$[@#?$!*\d]` },
  { token: 'word', pattern: String.raw`\b[a-z]+\b` },
  { token: 'number', pattern: number },
], 'if then else elif fi for in do done while until case esac function return local export select')

const grammars: Record<string, Grammar> = {
  ts: script, tsx: script, js: script, jsx: script, swift, css, json, html: markup, bash: shell, sh: shell,
}

// Splits the source into plain and highlighted runs. Every character lands in
// exactly one run, so the runs join back into the source.
export function highlightCode(source: string, language: string | undefined, highlight = true): CodeSegment[] {
  const rules = highlight && language ? grammars[language.toLowerCase()] : undefined
  if (!rules) return [{ text: source }]
  const segments: CodeSegment[] = []
  let last = 0
  for (const match of source.matchAll(rules.regex)) {
    const rule = rules.rules[match.findIndex((group, index) => index > 0 && group !== undefined) - 1]
    if (!rule) continue
    const lead = rule.lead?.exec(match[0])?.[0].length ?? 0
    const text = match[0].slice(lead)
    if (!text || (rule.token === 'word' && !rules.keywords.has(text))) continue
    const start = match.index + lead
    if (start > last) segments.push({ text: source.slice(last, start) })
    segments.push({ text, token: rule.token === 'word' ? 'keyword' : rule.token })
    last = start + text.length
  }
  if (last < source.length) segments.push({ text: source.slice(last) })
  return segments
}

// The runs regrouped by line, a run that spans lines (a block comment) split at each break.
export function codeLines(segments: readonly CodeSegment[]) {
  const lines: CodeSegment[][] = [[]]
  for (const segment of segments) {
    segment.text.split('\n').forEach((text, index) => {
      if (index > 0) lines.push([])
      if (text) lines[lines.length - 1].push({ text, token: segment.token })
    })
  }
  return lines
}

export const renderSegments = (segments: readonly CodeSegment[]) => segments.map((segment, index) => segment.token
  // biome-ignore lint/suspicious/noArrayIndexKey: a run is its position in the source
  ? <span key={index} className="sl-code-token" data-token={segment.token}>{segment.text}</span>
  : segment.text)

// Whether a language has a grammar here.
export const highlightable = (language: string | undefined) => Boolean(language && grammars[language.toLowerCase()])
