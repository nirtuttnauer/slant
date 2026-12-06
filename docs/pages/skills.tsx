import '../styles/docs-agents.css'
import { kitRepo } from '../../registry/shared/kit.mjs'
import type { DocPage } from '../types'

// What each file of the skill holds.
const files: [string, string][] = [
  ['SKILL.md', 'When to use Slant, setup, the <Slant theme> root, the conventions, an index of every component, and the MCP tools to call when they are connected. The agent reads this first.'],
  ['setup.md', 'Installing the package, loading the stylesheet once, the root, CSS layers, and the hosted stylesheet for pages with no build step.'],
  ['theming.md', 'The root\'s props, the built-in themes with every value, adding a theme of your own, the theme builder, and every --sl-* token by category.'],
  ['components/<Name>.md', 'One component: the import, what it is for, usage, the props tables, keyboard and accessibility, related components, the tokens it reads, and links to its docs page and source.'],
]

// Agent skills: install the Slant skill, what it teaches, how it pairs with
// the MCP server, and how it stays current.
const page: DocPage = {
  usage: `/plugin marketplace add nirtuttnauer/slant
/plugin install slant@tutn`,
  usageFile: 'Claude Code',
  notes: <>
    <p>Those two commands, typed in Claude Code, add this repository as a plugin marketplace named <code>tutn</code> and install its <code>slant</code> plugin, which carries the skill. From then on, Claude Code loads the skill when a task is React UI work with <code>@tutn/slant</code> or Slant, and leaves it out otherwise.</p>

    <h3>Without the plugin</h3>
    <p>A skill is a folder, so it can be copied in instead. From a checkout of the repository, into your personal skills, for every project:</p>
    <pre className="docs-agents-code"><code>cp -R skills/slant ~/.claude/skills/</code></pre>
    <p>Or into one project's skills, run from that project's root with the checkout's path in front of <code>skills/slant</code>:</p>
    <pre className="docs-agents-code"><code>cp -R skills/slant .claude/skills/</code></pre>
    <p>Without cloning, fetch it from this site. The folder is served at <a href="/kit/skills/slant/SKILL.md">/kit/skills/slant/</a>, and <code>files.txt</code> lists its files, one path per line:</p>
    <pre className="docs-agents-code"><code>{`base=https://tutn.io/kit/skills/slant; dest=~/.claude/skills/slant
curl -fsSL $base/files.txt | while read -r f; do mkdir -p "$dest/$(dirname "$f")"; curl -fsSL "$base/$f" -o "$dest/$f"; done`}</code></pre>
    <p>Run the same commands again to update a copied skill.</p>

    <h3>What it teaches</h3>
    <p>An agent that has never seen Slant guesses: a raw colour where a token belongs, <code>onChange</code> where Slant says <code>onValueChange</code>, a visible label passed as <code>label</code>. The skill gives it the rules up front. <code>SKILL.md</code> covers the themed root and the <a href="/lab/slant/docs/conventions">conventions</a>: refs and attributes, the <code>value</code>/<code>onValueChange</code>, <code>checked</code>/<code>onCheckedChange</code> and <code>open</code>/<code>onOpenChange</code> pairs, <code>tone</code>, <code>variant</code> and <code>size</code>, <code>label</code> as the accessible name, compound parts, <code>asChild</code>, tokens instead of raw colours, the slanted pixel, and what accessibility every component is held to.</p>
    <div className="docs-twins-wrap" role="region" aria-label="The skill's files" tabIndex={0}><table className="docs-twins docs-token-table">
      <thead><tr><th>File</th><th>What it holds</th></tr></thead>
      <tbody>{files.map(([file, holds]) => <tr key={file}><td><code>{file}</code></td><td>{holds}</td></tr>)}</tbody>
    </table></div>
    <p>Start with <a href="/kit/skills/slant/SKILL.md">SKILL.md</a>; the source is <a href={`${kitRepo}/tree/main/skills/slant`}>skills/slant</a> in the repository.</p>

    <h3>With the MCP server</h3>
    <p>The skill is what an agent knows before it starts. The <a href="/lab/slant/docs/mcp">MCP server</a> is what it can look up while it works: a component's full source, a search across props and tokens, a Lab recipe. When the server is connected, <code>SKILL.md</code> tells the agent to prefer its tools over the skill's own files, since they always answer for the installed version. Both are built from the same registry, so they never disagree, and each works without the other.</p>

    <h3>Keeping it current</h3>
    <p>Nothing in the skill is written by hand. <code>slant/registry/scripts/build_slant_skills.mjs</code> builds every file from the registry: the component list, the docs pages, the generated props and the tokens. After changing any of those, run:</p>
    <pre className="docs-agents-code"><code>npm run build:skills</code></pre>
    <p>It rewrites <code>slant/skills/slant/</code>, its mirror in <code>slant/registry/data/skills/slant/</code>, and the plugin, and removes files for components that no longer exist. <code>npm run check</code> runs the same script without writing, and fails when any file has drifted.</p>
  </>,
}

export default page
