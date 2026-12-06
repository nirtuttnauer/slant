// Writes Slant's agent skill from the registry (scripts/slant-registry.lib.mjs),
// so it cannot drift from the components it teaches:
//   skills/slant/                SKILL.md, setup.md, theming.md and
//                                components/<Name>.md, one per component
//   public/kit/skills/slant/     the same files, served from the site, plus
//                                files.txt, one relative path per line
//   .claude-plugin/marketplace.json, plugins/slant/.claude-plugin/plugin.json
//                                the Claude Code plugin that carries the skill;
//                                plugins/slant/skills/slant is a symlink to
//                                skills/slant, which Claude Code copies in when
//                                it installs the plugin from the git marketplace
// The renderers are pure functions of the registry data, exported for
// scripts/slant-skills.test.mjs; only the main block at the end reads or writes.
//
//   npm run build:skills     writes them, and removes files the registry no longer has
//   npm run check:skills     fails when any of them has drifted or is stale (CI)
import { lstat, mkdir, readdir, readFile, readlink, rm, rmdir, symlink, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const skillDir = 'skills/slant';
export const mirrorDir = 'registry/data/skills/slant';
export const marketplaceFile = '.claude-plugin/marketplace.json';
export const pluginDir = 'plugins/slant';
export const pluginFile = `${pluginDir}/.claude-plugin/plugin.json`;
export const pluginSkillLink = `${pluginDir}/skills/slant`;
// Relative to the link's own folder, plugins/slant/skills/.
export const pluginSkillTarget = '../../../skills/slant';

// The Slant MCP server's tools (packages/slant-mcp), named for agents that have it connected.
const mcpTools = [
  ['list_components', 'every component with its group and a line on what it is'],
  ['get_component', 'one component: docs, props, usage, accessibility and source; `name` takes any export, any case'],
  ['search', 'components, docs pages, recipes, tokens and props'],
  ['get_conventions', 'the rules every component follows'],
  ['get_tokens', 'every `--sl-*` token with its values'],
  ['get_themes', 'the themes, how to add one, and the theme builder'],
  ['get_recipe', 'Lab recipes with their SwiftUI twins; no name lists them all'],
];

// ---------------------------------------------------------------------------
// Markdown helpers

// Inline code that survives backticks in the text.
export const code = text => {
  const value = String(text);
  if (!value.includes('`')) return `\`${value}\``;
  return `\`\` ${value} \`\``;
};

// One table cell: no line breaks, and `|` escaped so it cannot end the cell
// (GitHub-flavoured Markdown unescapes it inside code spans too).
export const cell = text => String(text ?? '').replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|');

export const table = (head, rows) => [
  `| ${head.join(' | ')} |`,
  `| ${head.map(() => '---').join(' | ')} |`,
  ...rows.map(row => `| ${row.map(cell).join(' | ')} |`),
].join('\n');

// A fenced block whose fence is longer than any backtick run inside it.
export const fence = (text, lang = '') => {
  const longest = Math.max(2, ...[...String(text).matchAll(/`+/g)].map(match => match[0].length));
  const bar = '`'.repeat(longest + 1);
  return `${bar}${lang}\n${String(text).replace(/\n+$/, '')}\n${bar}`;
};

// The first sentence, for one-line descriptions.
export const firstSentence = text => {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim();
  const match = /^(.+?[.!?])\s+(?=[A-Z`<*_["'])/.exec(value);
  return match ? match[1] : value;
};

const capitalise = text => text.charAt(0).toUpperCase() + text.slice(1);
const unique = list => [...new Set(list)];
const humanList = list => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;

// Root-relative links in the registry's Markdown ([x](/lab/…)) point at the site.
const absolute = (markdown, origin) => String(markdown ?? '').replace(/\]\(\/(?!\/)/g, `](${origin}/`).trim();

// Headings in borrowed Markdown sit at least `level` deep.
const nest = (markdown, level) => {
  let inFence = false;
  return markdown.split('\n').map(line => {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    const match = !inFence && /^(#{1,6})\s/.exec(line);
    if (!match || match[1].length >= level) return line;
    return '#'.repeat(level) + line.slice(match[1].length);
  }).join('\n');
};

const join2 = blocks => `${blocks.filter(block => block !== undefined && block !== null && block !== '').join('\n\n')}\n`;

// ---------------------------------------------------------------------------
// Data access

function context({ registry, items, recipes, pkg }) {
  const origin = new URL(registry.homepage).origin;
  const doc = slug => registry.docs.find(entry => entry.slug === slug);
  const docLink = (slug, label) => {
    const entry = doc(slug);
    return entry ? `[${label ?? entry.title}](${entry.url})` : undefined;
  };
  const components = registry.components.map(component => {
    const item = items[component.name];
    if (!item) throw new Error(`The registry lists ${component.name} but has no item for it`);
    return { ...component, item };
  });
  const byName = new Map(components.map(component => [component.name, component]));
  const recipeBySlug = new Map(registry.recipes.map(recipe => [recipe.slug, { ...recipe, ...(recipes?.[recipe.slug] ?? {}) }]));
  const themeIds = registry.themes.map(theme => theme.id);
  // Exports whose generated props include `name`.
  const withProp = name => components.flatMap(component => Object.entries(component.item.props ?? {})
    .filter(([, rows]) => rows.some(row => row.name === name))
    .map(([exportName, rows]) => ({ exportName, required: rows.find(row => row.name === name).required === true })));
  return { registry, items, pkg, origin, doc, docLink, components, byName, recipeBySlug, themeIds, withProp };
}

const componentFile = name => `components/${name}.md`;

// ---------------------------------------------------------------------------
// SKILL.md

function renderFrontmatter(ctx) {
  const { registry } = ctx;
  const themes = humanList(registry.themes.map(theme => theme.name));
  const description = `Build and edit React UI with ${registry.name} (${registry.package}), TUTN's React component kit: `
    + `its themed <Slant> root, ${registry.components.length} components and their props, the shared conventions, `
    + `the --sl-* design tokens and the ${themes} themes. Use when code imports ${registry.package} or loads slant.css, `
    + `when the user mentions Slant, a Slant component or theme, or --sl-* tokens, or asks for React UI in a project that uses Slant.`;
  return ['---', 'name: slant', `description: ${JSON.stringify(description)}`, `license: ${registry.license}`,
    'metadata:', `  version: ${JSON.stringify(registry.version)}`, `  homepage: ${registry.homepage}`, '---'].join('\n');
}

function renderRules(ctx) {
  const { registry, withProp, byName, components } = ctx;
  const colourTokens = registry.tokens.filter(token => token.category === 'color').map(token => code(token.name));
  const slant = registry.tokens.find(token => token.name === '--sl-slant');
  const labelled = withProp('label');
  const required = labelled.filter(entry => entry.required).map(entry => code(entry.exportName));
  const optional = labelled.filter(entry => !entry.required).map(entry => code(entry.exportName));
  const tones = unique(withProp('tone').map(entry => entry.exportName)).map(code);
  const asChild = unique(withProp('asChild').map(entry => entry.exportName)).map(code);
  const pixelProps = unique(withProp('pixel').map(entry => entry.exportName)).map(code);
  const pixel = byName.get('Pixel');
  const focus = registry.tokens.find(token => token.name === '--sl-focus-ring');
  const compound = components.filter(component => (component.item.usage ?? '').includes(`<${component.name}.`)).map(component => code(component.name));

  return join2([
    '## Rules',
    [
      '- **Use a Slant component before writing your own.** Find it in the [index](#components) and read its file before using it: the props there are generated from the source. Do not guess a prop.',
      '- **Every component forwards its ref** to the element it renders, and passes `className`, `style`, `id`, `data-*`, `aria-*` and handlers through to it. Its file says when that element is not the outer one.',
      '- **State props have fixed names.** `value` / `defaultValue` / `onValueChange` for the main value, `checked` / `defaultChecked` / `onCheckedChange` for on and off, `open` / `defaultOpen` / `onOpenChange` for anything that opens. Pass the value and the handler to control a component, or a default (or nothing) to let it keep its own. Actions keep plain names: `onRun`, `onSelect`, `onDismiss`.',
      `- **\`tone\` is meaning, \`variant\` is emphasis, \`size\` is \`sm\` / \`md\` / \`lg\`.** Pick the tone by what it means: \`neutral\`, \`accent\`, \`success\`, \`warning\` or \`danger\`. Components with a \`tone\`: ${humanList(tones)}. Never set \`--sl-tone*\` yourself; \`tone\` sets it through \`data-tone\`.`,
      `- **\`label\` is only the accessible name**, a plain string; visible text is \`children\`, \`title\` or a named slot.${required.length ? ` Required on ${humanList(required)}.` : ''}${optional.length ? ` Optional on ${humanList(optional)}.` : ''}`,
      `- **Uniform content takes an array, rich content takes compound parts.** \`items\`, \`options\` and \`columns\` are short and hard to get wrong; parts such as \`Tabs.List\` and \`Menu.Item\` take any children. ${compound.length ? `Usage with parts: ${humanList(compound)}.` : ''}`.trim(),
      `- **\`asChild\` renders your element with the component's look and behaviour**, such as a link or a router's \`Link\` as a button${asChild.length ? ` (${humanList(asChild)})` : ''}.`,
      `- **Tokens only, no raw colours.** Colour comes from the theme: ${colourTokens.join(', ')}. Never write hex, rgb or named colours in styles around Slant; use \`var(--sl-…)\` for spacing, radii, type and motion too. To change a colour, change the theme ([theming.md](theming.md)).`,
      `- **The slanted pixel is the mark.** It is a small square leaning by \`--sl-slant\`${slant?.value ? ` (\`${slant.value}\`)` : ''}. ${pixel ? `Use [\`Pixel\`](${componentFile('Pixel')})` : 'Use `Pixel`'}${pixelProps.length ? ` or the \`pixel\` prop (${humanList(pixelProps)})` : ''} instead of drawing one, and \`transform: var(--sl-slant)\` to lean your own element the same way.`,
      `- **Keep it accessible.** Give icon-only buttons an \`aria-label\`. Do not convey state by colour alone; write it out. Keep the focus ring${focus ? ` (\`--sl-focus-ring\`)` : ''}: never remove outlines. Each component file lists its keyboard behaviour and accessibility notes; keep them working when you compose. Slant's own strings come from the root's \`messages\`, and \`<Slant dir="rtl">\` mirrors the layout.`,
      '- **Overrides need no `!important`.** The stylesheet sits in `@layer slant`, so any unlayered rule of yours wins. Keep your element resets (`button { color: inherit }`) in a layer declared first, `@layer base, slant;`. Modifiers are `data-*` attributes, never extra class names.',
      '- **Give data its own text.** Labels, counts and names come from the project, not from the usage snippets in these files.',
    ].join('\n'),
  ]);
}

function renderComponentIndex(ctx) {
  const { registry, components } = ctx;
  const groups = registry.componentGroups.map(group => {
    const members = components.filter(component => component.group === group);
    if (!members.length) return '';
    return `### ${capitalise(group)}\n\n${table(['Component', 'What it is', 'Docs'], members.map(component => [
      `[${component.name}](${componentFile(component.name)})`,
      firstSentence(component.description),
      `[${component.docs.title}](${component.docs.url})`,
    ]))}`;
  });
  return join2([
    '## Components',
    `${components.length} components, by group. Each file has the import, the description, the usage, a props table per export, keyboard and accessibility notes, related components, the tokens its styles read, and links to the docs and the source.`,
    ...groups,
  ]);
}

export function renderSkillMd(data) {
  const ctx = context(data);
  const { registry, docLink, origin } = ctx;
  const conventions = registry.conventions;
  const firstTheme = registry.themes[0];
  const link = (label, url) => url ? `[${label}](${url})` : undefined;
  const links = [
    link(`${registry.name} docs`, registry.homepage),
    ...['getting-started', 'conventions', 'theming', 'tokens', 'style', 'theme', 'mcp'].map(slug => docLink(slug)),
    link('Registry JSON', registry.urls?.registry),
    link('Hosted stylesheet', registry.urls?.stylesheet),
    link('This skill, hosted', registry.urls?.skill),
    link('Source on GitHub', registry.source),
  ].filter(Boolean);

  return join2([
    renderFrontmatter(ctx),
    `# ${registry.name}`,
    `${registry.name} is TUTN's React UI kit, \`${registry.package}\` ${registry.version} (${registry.license}): one stylesheet, one themed root, and ${registry.components.length} components that all read the same \`--sl-*\` tokens. ${firstSentence(registry.description)}`,
    '## When to use it',
    [
      `- The project depends on \`${registry.package}\`, imports from it, or links the hosted \`slant.css\`.`,
      '- The user asks for Slant, a Slant component or theme, or `--sl-*` tokens.',
      '- You are adding React UI to a project that already uses Slant: use its components and tokens rather than another kit or hand-made controls.',
      '',
      `It is for React on the web. The SwiftUI twin, TUTNKit, reads the same themes${docLink('swiftui') ? ` (${docLink('swiftui', 'SwiftUI docs')})` : ''}.`,
    ].join('\n'),
    '## Setup',
    `Load the stylesheet once, then wrap the tree in a themed root. ${capitalise(firstTheme.name)} is the default theme. Install, peer dependencies, CSS layers and the no-build hosted stylesheet: [setup.md](setup.md).`,
    fence(`import '${registry.package}/styles.css'\nimport { Slant, Button } from '${registry.package}'\n\nexport function App() {\n  return <Slant theme="${firstTheme.id}">\n    <Button variant="primary">Deploy</Button>\n  </Slant>\n}`, 'tsx'),
    '## The root: `<Slant theme>`',
    [
      `Every component reads the tokens of the nearest \`.slant\` root, so nothing renders right outside one. \`theme\` is one of ${humanList(registry.themes.map(theme => `\`${theme.id}\``))}. A nested root with a theme re-themes its subtree; one without keeps its parent's.`,
      '',
      '- `dir="rtl"` mirrors the layout, and arrow keys swap.',
      '- `density` (`compact`, `regular`, `comfortable`) moves the whole control-height scale.',
      '- `messages` replaces Slant\'s own strings ("Dismiss", "Previous month"), merged over the parent root\'s.',
      '',
      `Themes, every token and adding your own theme: [theming.md](theming.md).`,
    ].join('\n'),
    renderRules(ctx).trimEnd(),
    conventions?.markdown ? join2([
      '## Conventions',
      `The full rulebook, from the [Conventions](${conventions.url}) page.`,
      conventions.usage ? fence(conventions.usage, 'tsx') : undefined,
      nest(absolute(conventions.markdown, origin), 3),
    ]).trimEnd() : undefined,
    renderComponentIndex(ctx).trimEnd(),
    '## With the Slant MCP server',
    [
      `If the Slant MCP server is connected (its tools show up as \`mcp__slant__…\`), prefer \`get_component\` and \`search\` over these files: they answer from the same registry, always for the version installed, and \`get_component\` includes the source. Its seven tools:`,
      '',
      ...mcpTools.map(([name, does]) => `- \`${name}\`: ${does}.`),
      '',
      docLink('mcp') ? `To connect it, see ${docLink('mcp', 'the MCP server docs')}.` : '',
    ].join('\n').trim(),
    '## Links',
    links.map(entry => `- ${entry}`).join('\n'),
  ]);
}

// ---------------------------------------------------------------------------
// setup.md

export function renderSetupMd(data) {
  const ctx = context(data);
  const { registry, pkg, doc, docLink, items, origin } = ctx;
  const start = doc('getting-started');
  // The Getting started page itself (readDocPage), when the caller read it.
  const page = data.gettingStarted ?? {};
  const firstTheme = registry.themes[0];
  const stylesheet = Object.keys(pkg?.exports ?? {}).find(key => key.endsWith('.css'))?.replace(/^\.\//, '') ?? 'styles.css';
  const peers = Object.entries(pkg?.peerDependencies ?? {});
  const slant = items.Slant;
  const hosted = registry.urls?.stylesheet;
  const exampleClasses = unique(['Button', 'Badge'].flatMap(name => items[name]?.classes?.slice(0, 1) ?? [])).map(code);

  return join2([
    '# Set up Slant',
    start ? `${start.description} Docs: [${start.title}](${start.url}).` : undefined,
    '## Install',
    [
      `\`${registry.package}\` ${registry.version}, ${registry.license}.${peers.length ? ` Peer dependencies: ${peers.map(([name, range]) => `\`${name}\` ${range}`).join(', ')}.` : ''}`,
      '',
      pkg?.private
        ? `The package is not on npm yet. Inside the [repository](${registry.repository}) it is the npm workspace at \`react\`, and an app in the same repository depends on it by name. Elsewhere, use the hosted stylesheet below, or copy \`react\` in as a workspace.`        : fence(`npm i ${registry.package}`, 'bash'),
    ].join('\n'),
    '## Load the stylesheet and add a root',
    fence(page.usage ?? `import '${registry.package}/${stylesheet}'\nimport { Slant, Button } from '${registry.package}'\n\nexport function App() {\n  return <Slant theme="${firstTheme.id}">\n    <Button variant="primary">Deploy</Button>\n  </Slant>\n}`, 'tsx'),
    slant ? `\`<Slant>\` takes ${humanList(Object.values(slant.props ?? {}).flat().map(row => code(row.name)))}; see [theming.md](theming.md#the-root).` : undefined,
    page.markdown ? `## From the ${start?.title ?? 'Getting started'} page\n\n${nest(absolute(page.markdown, origin), 3)}` : undefined,
    '## CSS layers',
    'Keep your own element resets in a layer declared before Slant\'s, so they cannot restyle its controls; unlayered rules of yours still win over Slant without `!important`.',
    fence('@layer base, slant;\n\n@layer base {\n  button { color: inherit; }\n}', 'css'),
    hosted ? '## No build step: the hosted stylesheet' : undefined,
    hosted ? [
      `Link [${hosted}](${hosted}), wrap the markup in a \`.slant\` root with a \`data-theme\`, and use the \`sl-*\` classes the components render${exampleClasses.length ? ` (${humanList(exampleClasses)}, …)` : ''}; each component file lists its classes. Modifiers are \`data-*\` attributes, such as \`data-variant\` and \`data-tone\`.`,
      '',
      fence(`<link rel="stylesheet" href="${hosted}">\n\n<div class="slant" data-theme="${registry.themes.at(1)?.id ?? firstTheme.id}">\n  …\n</div>`, 'html'),
      registry.urls?.tokens ? `\nThe tokens as JSON: [${registry.urls.tokens}](${registry.urls.tokens}).` : '',
    ].join('\n').trim() : undefined,
    '## Next',
    [
      '- [SKILL.md](SKILL.md): the rules and the component index.',
      '- [theming.md](theming.md): the themes, every token, and adding your own theme.',
      docLink('conventions') ? `- ${docLink('conventions')}: what every component shares.` : undefined,
    ].filter(Boolean).join('\n'),
  ]);
}

// ---------------------------------------------------------------------------
// theming.md

const px = value => typeof value === 'number' ? `${value}px` : String(value);

function tokenValue(token, themeIds) {
  if (token.value !== undefined) return code(token.value);
  const values = Object.entries(token.values ?? {});
  if (!values.length) return '';
  if (values.every(([key]) => themeIds.includes(key))) {
    const distinct = unique(values.map(([, value]) => value));
    return distinct.length === 1 ? code(distinct[0]) : 'per theme, see [Built-in themes](#built-in-themes)';
  }
  return values.map(([key, value]) => `${key} ${code(value)}`).join(' · ');
}

export function renderThemingMd(data) {
  const ctx = context(data);
  const { registry, items, doc, docLink, themeIds } = ctx;
  const theming = doc('theming');
  const builder = doc('theme');
  const themes = registry.themes;
  const slant = items.Slant;
  const colourNames = unique(themes.flatMap(theme => Object.keys(theme.color)));
  const themeRows = [
    ['id', ...themes.map(theme => code(theme.id))],
    ['Scheme', ...themes.map(theme => theme.scheme)],
    ...colourNames.map(name => [code(`--sl-${name}`), ...themes.map(theme => theme.color[name] ? code(theme.color[name]) : '')]),
    ['Radius small / medium / large', ...themes.map(theme => `${px(theme.radius.small)} / ${px(theme.radius.medium)} / ${px(theme.radius.large)}`)],
    ['Shadow colour, opacity sm / md / lg', ...themes.map(theme => theme.shadow ? `${code(theme.shadow.color)}, ${theme.shadow.opacity.sm} / ${theme.shadow.opacity.md} / ${theme.shadow.opacity.lg}` : '')],
  ];
  // The variables a theme sets, as the first theme sets them.
  const first = themes[0];
  const themed = registry.tokens.filter(token => token.values && Object.keys(token.values).some(key => themeIds.includes(key)));
  const block = [`.slant[data-theme="custom"] {`, `  color-scheme: ${first.scheme};`,
    ...themed.map(token => `  ${token.name}: ${token.values[first.id]};`), '}'].join('\n');
  const categories = unique(registry.tokens.map(token => token.category));

  return join2([
    '# Theming Slant',
    theming ? `${theming.description} Docs: [${theming.title}](${theming.url}).` : undefined,
    'A theme is a set of `--sl-*` values on `.slant[data-theme]`: the colours, three corner radii, three shadows, and the `color-scheme` that native scrollbars and form controls follow. Components read only the tokens, so a theme restyles everything at once.',
    '## The root',
    slant?.usage ? fence(slant.usage, 'tsx') : undefined,
    slant?.props?.Slant ? `### \`<Slant>\` props\n\n${renderPropsTable(slant.props.Slant)}` : undefined,
    'The root hands its settings to everything inside through React context. A nested root inherits `theme`, `dir` and `density` unless it sets its own, and its `messages` merge over its parent\'s. Overlays such as Menu render outside your tree in a host that carries the same theme, direction and density.',
    '## Built-in themes',
    `${humanList(themes.map(theme => `${theme.name} (\`${theme.id}\`, ${theme.scheme})`))}. ${first.name} is the default: the outermost root without a \`theme\` uses it. The \`themes\` export lists them for a switcher.`,
    table(['', ...themes.map(theme => theme.name)], themeRows),
    '## Add a theme',
    `Declare its tokens in your own stylesheet and set \`data-theme="custom"\` on the root yourself; the \`theme\` prop is typed to the built-in ids. Slant's rules are in \`@layer slant\`, so yours win without extra specificity. This is every variable a theme sets, with ${first.name}'s values to start from:`,
    fence(block, 'css'),
    'Set `--sl-font-sans` and `--sl-font-mono` on the root to use your own faces. Keep text readable: `--sl-text` and `--sl-muted` on `--sl-bg` and `--sl-surface`, and `--sl-accent-text` on `--sl-accent`, need enough contrast.',
    builder ? `The [${builder.title}](${builder.url}) does this in the browser: start from a built-in theme or your own colours, watch real components restyle, check contrast, and export the CSS block, a \`kit-tokens.json\` entry or a SwiftUI theme.` : undefined,
    '## Tokens',
    `Every \`--sl-*\` variable the stylesheet declares, by category.${docLink('tokens') ? ` Docs: ${docLink('tokens')}.` : ''} Set the theme colours, radii, shadows and fonts; density moves the control heights through the root. \`--sl-tone\`, \`--sl-tone-soft\` and \`--sl-tone-text\` are internal: \`tone\` sets them through \`data-tone\`.`,
    ...categories.map(category => {
      const tokens = registry.tokens.filter(token => token.category === category);
      const described = tokens.some(token => token.description);
      return `### ${capitalise(category)}\n\n${table(described ? ['Token', 'Value', 'What it drives'] : ['Token', 'Value'],
        tokens.map(token => [code(token.name), tokenValue(token, themeIds), ...(described ? [token.description ?? ''] : [])]))}`;
    }),
  ]);
}

// ---------------------------------------------------------------------------
// components/<Name>.md

export function renderPropsTable(rows) {
  return table(['Prop', 'Type', 'Default', 'Description'], rows.map(row => [
    code(row.name),
    row.type ? code(row.type) : '',
    row.required ? '**required**' : row.default ? code(row.default) : '—',
    row.description ?? '',
  ]));
}

export function renderComponentMd(data, name) {
  const ctx = context(data);
  const { registry, byName, recipeBySlug, origin } = ctx;
  const component = byName.get(name);
  if (!component) throw new Error(`No component ${name} in the registry`);
  const { item } = component;
  const sharedWith = ctx.components.filter(other => other.docs.slug === component.docs.slug && other.name !== name).map(other => other.name);
  const props = item.props ?? {};
  const propSections = item.exports.map(exportName => {
    const rows = props[exportName];
    if (!rows) return `### \`${exportName}\`\n\n${/^use[A-Z]/.test(exportName) ? 'A hook: the usage above shows the call.' : 'No generated table; see the docs page.'}`;
    if (!rows.length) return `### \`${exportName}\`\n\nNo props of its own: it takes the attributes of the element it renders.`;
    return `### \`${exportName}\`\n\n${renderPropsTable(rows)}`;
  });
  const recipes = (item.recipes ?? []).map(slug => recipeBySlug.get(slug)).filter(Boolean);

  return join2([
    `# ${name}`,
    item.description || component.description,
    fence(item.import, 'tsx'),
    [
      `- Group: ${component.group}. Since ${component.since}, ${component.status}.`,
      `- Docs: [${item.docs?.title ?? component.docs.title}](${item.docs?.url ?? component.docs.url})${sharedWith.length ? `, shared with ${humanList(sharedWith.map(other => `[${other}](${other}.md)`))}` : ''}`,
      item.source ? `- Source: [${item.source.path}](${item.source.url})` : undefined,
    ].filter(Boolean).join('\n'),
    item.usage ? '## Usage' : undefined,
    item.usage ? fence(item.usage, 'tsx') : undefined,
    '## Props',
    'Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.',
    ...propSections,
    item.extraProps?.length ? `### More props, from the docs page\n\n${renderPropsTable(item.extraProps)}` : undefined,
    item.docs?.markdown ? `## Notes\n\n${nest(absolute(item.docs.markdown, origin), 3)}` : undefined,
    item.keyboard?.length ? `## Keyboard\n\n${table(['Keys', 'Does'], item.keyboard.map(entry => [entry.keys, entry.does]))}` : undefined,
    item.accessibility?.length ? `## Accessibility\n\n${item.accessibility.map(line => `- ${line}`).join('\n')}` : undefined,
    item.related?.length ? `## Related\n\n${item.related.map(other => byName.has(other)
      ? `- [${other}](${other}.md): ${firstSentence(byName.get(other).description)}`
      : `- \`${other}\``).join('\n')}` : undefined,
    recipes.length ? `## Lab recipes\n\n${recipes.map(recipe => `- [${recipe.title}](${recipe.url}): ${recipe.description}${recipe.swift?.name ? ` SwiftUI twin: \`${recipe.swift.name}\`.` : ''}`).join('\n')}` : undefined,
    item.tokens?.length || item.classes?.length ? '## Styles' : undefined,
    item.classes?.length ? `Classes: ${item.classes.map(code).join(', ')}.` : undefined,
    item.tokens?.length ? `Tokens its styles read: ${item.tokens.map(code).join(', ')}. See [theming.md](../theming.md#tokens).` : undefined,
    `---\n\n[All components](../SKILL.md#components) · [Theming](../theming.md) · [${registry.name} docs](${registry.homepage})`,
  ]);
}

// ---------------------------------------------------------------------------
// The whole skill, the mirror and the plugin

// Map of path (relative to skills/slant) to text, in a fixed order.
export function renderSkill(data) {
  const files = new Map();
  files.set('SKILL.md', renderSkillMd(data));
  files.set('setup.md', renderSetupMd(data));
  files.set('theming.md', renderThemingMd(data));
  for (const component of data.registry.components) files.set(componentFile(component.name), renderComponentMd(data, component.name));
  return files;
}

// The hosted copy adds files.txt, so it can be fetched without a directory listing.
export function renderMirror(skill) {
  const files = new Map(skill);
  files.set('files.txt', `${[...skill.keys()].join('\n')}\n`);
  return files;
}

const json = value => `${JSON.stringify(value, null, 2)}\n`;

export function renderPlugin({ registry }) {
  const origin = new URL(registry.homepage).origin;
  const description = `Teaches Claude Code ${registry.name} (${registry.package}), TUTN's React UI kit: setup, the themed root, the conventions, the tokens and themes, and a page per component, generated from the registry.`;
  return new Map([
    [marketplaceFile, json({
      name: 'tutn',
      owner: { name: 'TUTN', url: origin },
      description: `TUTN's Claude Code plugins: ${registry.name}, the React UI kit behind ${origin.replace(/^https?:\/\//, '')}.`,
      plugins: [{
        name: 'slant',
        source: `./${pluginDir}`,
        description,
        category: 'development',
        tags: ['react', 'ui-kit', 'design-system', 'components', 'skill'],
      }],
    })],
    [pluginFile, json({
      name: 'slant',
      displayName: registry.name,
      version: registry.version,
      description,
      author: { name: 'Nir Tuttnauer', url: origin },
      homepage: registry.homepage,
      repository: registry.repository,
      license: registry.license,
      keywords: ['slant', 'react', 'ui-kit', 'design-system', 'css-variables'],
    })],
  ]);
}

// Every generated file, by path from the repository root.
export function renderOutputs(data) {
  const skill = renderSkill(data);
  const outputs = new Map();
  for (const [path, text] of skill) outputs.set(`${skillDir}/${path}`, text);
  for (const [path, text] of renderMirror(skill)) outputs.set(`${mirrorDir}/${path}`, text);
  for (const [path, text] of renderPlugin(data)) outputs.set(path, text);
  return outputs;
}

// ---------------------------------------------------------------------------
// Write or check

// Every file and symlink under `dir`, not following links.
async function walk(dir) {
  const found = [];
  const entries = await readdir(dir, { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await walk(path));
    else found.push(path);
  }
  return found;
}

async function removeEmptyDirs(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => null);
  if (!entries) return;
  for (const entry of entries) if (entry.isDirectory()) await removeEmptyDirs(join(dir, entry.name));
  if (!(await readdir(dir)).length) await rmdir(dir);
}

// The registry, plus the package manifest (peer dependencies, the stylesheet
// export) and the Getting started page, read the way the registry reads pages.
export async function loadSkillData(root) {
  const { buildSlantRegistry, readDocPage } = await import('./slant-registry.lib.mjs');
  const data = await buildSlantRegistry();
  const pkg = JSON.parse(await readFile(resolve(root, 'react/package.json'), 'utf8'));
  const gettingStarted = await readDocPage(resolve(root, 'docs/pages/getting-started.tsx'));
  return { ...data, pkg, gettingStarted };
}

async function main() {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const file = path => resolve(root, path);
  const write = process.argv.includes('--write');
  const outputs = renderOutputs(await loadSkillData(root));

  const drifted = [];
  for (const [path, text] of outputs) {
    const current = await readFile(file(path), 'utf8').catch(() => null);
    if (current === text) continue;
    drifted.push(path);
    if (write) {
      await mkdir(dirname(file(path)), { recursive: true });
      await writeFile(file(path), text);
    }
  }

  // Files in the generated folders that the registry no longer produces.
  const link = file(pluginSkillLink);
  const owned = [skillDir, mirrorDir, pluginDir].map(file);
  const stale = (await Promise.all(owned.map(walk))).flat()
    .map(path => relative(root, path).split(sep).join('/'))
    .filter(path => !outputs.has(path) && path !== pluginSkillLink);
  for (const path of stale) if (write) await rm(file(path));
  if (write && stale.length) for (const dir of owned) await removeEmptyDirs(dir);

  // The plugin's skill is a link to skills/slant, not a copy.
  const target = await lstat(link).then(stats => stats.isSymbolicLink() ? readlink(link) : 'not a symlink').catch(() => null);
  const linkOk = target === pluginSkillTarget;
  if (!linkOk && write) {
    await rm(link, { recursive: true, force: true });
    await mkdir(dirname(link), { recursive: true });
    await symlink(pluginSkillTarget, link, 'dir');
  }

  const count = outputs.size;
  if (write) {
    const changes = drifted.length + stale.length + (linkOk ? 0 : 1);
    console.log(`Wrote the Slant skill: ${count} files${changes ? `, ${drifted.length} changed, ${stale.length} removed${linkOk ? '' : ', plugin link made'}` : ', all already current'}.`);
    return;
  }
  for (const path of drifted) console.error(`✖ ${path} is out of date.`);
  for (const path of stale) console.error(`✖ ${path} is stale: the registry no longer has it.`);
  if (!linkOk) console.error(`✖ ${pluginSkillLink} should be a symlink to ${pluginSkillTarget}.`);
  if (drifted.length || stale.length || !linkOk) {
    console.error('The Slant skill is out of date; run npm run build:skills.');
    process.exit(1);
  }
  console.log(`The Slant skill matches the registry: ${count} files and the plugin link.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
