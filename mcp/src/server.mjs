// The Slant MCP server: seven read-only tools over the Slant registry that
// ./data.mjs loads. Each tool answers with compact Markdown for the agent to
// read, and the same facts as structuredContent. bin/slant-mcp.mjs connects
// it to stdio; the tests connect it the same way.
//
//   const server = createSlantServer(await loadSlantData())
//   await server.connect(new StdioServerTransport())
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import * as z from 'zod';

// The tools as clients list them. public/.well-known/mcp/server.json repeats
// these, and test/card.test.mjs keeps the two equal.
export const tools = {
  list_components: {
    title: 'List components',
    description: 'Every Slant component with its group, exports, one-line description and docs page. Pass `group` to narrow the list.',
  },
  get_component: {
    title: 'Get a component',
    description: 'One Slant component in full: the import, description, docs notes, props tables, usage example, keyboard and accessibility notes, related components, CSS classes and tokens, and its source code. `name` takes any export in any case (`useToast` finds Toast); `include` limits the sections.',
  },
  search: {
    title: 'Search Slant',
    description: 'Search Slant\'s components, props, docs pages, Lab recipes and tokens by keyword. Returns the best matches, each with the tool call that reads it in full.',
  },
  get_conventions: {
    title: 'Get the conventions',
    description: 'The rules every Slant component follows: refs and attributes, the value/onValueChange state pairs, tone, variant and size, data arrays and compound parts, asChild, forms, and styles in @layer slant. Read it before writing Slant code.',
  },
  get_tokens: {
    title: 'Get the tokens',
    description: 'Slant\'s --sl-* CSS variables: colours and radii per theme, shadows, spacing, type sizes, control heights per density, motion, layers and the focus ring. Pass `theme` or `category` to narrow them.',
  },
  get_themes: {
    title: 'Get the themes',
    description: 'The built-in themes with every colour, radius and shadow, how to add your own as a `.slant[data-theme="<id>"]` CSS block, and a link to the theme builder.',
  },
  get_recipe: {
    title: 'Get a recipe',
    description: 'A Lab recipe: a working composition of Slant components with its SwiftUI twin, usage, keyboard and accessibility notes, and source. `name` matches the slug, id, title or Swift name; leave it out to list every recipe.',
  },
};

// The sections get_component can return; the header and description always come.
export const componentSections = ['docs', 'props', 'usage', 'accessibility', 'related', 'styling', 'source'];
const recipeSources = ['react', 'swift', 'both', 'none'];

const instructions = [
  'Slant is TUTN\'s React UI kit, @tutn/slant.',
  'Call get_conventions once before writing Slant code.',
  'Find components with search or list_components, then read one with get_component: props, usage, accessibility and source.',
  'Style with the --sl-* tokens (get_tokens, get_themes), never raw colours.',
  'get_recipe returns complete compositions with their SwiftUI twins.',
].join(' ');

// Markdown helpers. Inline code survives backticks, table cells survive pipes
// and newlines, and a fence is always longer than any backtick run inside it.
const code = value => {
  const text = String(value);
  return text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``;
};
const cell = value => String(value ?? '').replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|');
const table = (head, rows) => [
  `| ${head.map(cell).join(' | ')} |`,
  `|${head.map(() => '---').join('|')}|`,
  ...rows.map(row => `| ${row.map(cell).join(' | ')} |`),
].join('\n');
function fence(text, language = '') {
  const runs = String(text).match(/`+/g) ?? [];
  const bar = '`'.repeat(Math.max(3, ...runs.map(run => run.length + 1)));
  return `${bar}${language}\n${String(text).replace(/\n+$/, '')}\n${bar}`;
}
const languages = { tsx: 'tsx', ts: 'ts', jsx: 'jsx', js: 'js', mjs: 'js', swift: 'swift', css: 'css' };
const languageOf = path => languages[String(path).split('.').pop()] ?? '';
// The first sentence, for one-line summaries; structuredContent keeps the whole text.
const firstSentence = text => /^[\s\S]+?[.!?](?=\s|$)/.exec(String(text ?? ''))?.[0] ?? String(text ?? '');
const bullets = list => list.map(entry => `- ${entry}`).join('\n');
const keyboardList = keys => bullets(keys.map(({ keys: pressed, does }) => `${code(pressed)}: ${does}`));
const blocks = parts => parts.filter(Boolean).join('\n\n');
const call = (tool, args = {}) => ({ tool, arguments: args });
const showCall = next => `${next.tool} ${JSON.stringify(next.arguments)}`;

const reply = (text, structuredContent) => ({ content: [{ type: 'text', text }], structuredContent });
const failure = text => ({ content: [{ type: 'text', text }], isError: true });

const unique = values => [...new Set(values.filter(Boolean))];
// Names compared without case, spaces or punctuation: "stat-card" is StatCard.
const squash = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

function editDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

// The candidates nearest to `query`: those containing it (or contained in it) first, then by edit distance.
export function nearest(query, candidates, count = 5) {
  const wanted = squash(query);
  return unique(candidates)
    .map(candidate => {
      const key = squash(candidate);
      const contains = wanted && key && (key.includes(wanted) || wanted.includes(key));
      return { candidate, rank: contains ? -1 : editDistance(wanted, key) };
    })
    .sort((a, b) => a.rank - b.rank || a.candidate.localeCompare(b.candidate))
    .slice(0, count)
    .map(entry => entry.candidate);
}

// Search text: lower case, with camelCase also split into words, so "date"
// finds DateRange and "onvaluechange" finds onValueChange.
function words(value) {
  const text = (Array.isArray(value) ? value : [value]).filter(Boolean).join(' ');
  return `${text} ${text.replace(/([a-z0-9])([A-Z])/g, '$1 $2')}`.toLowerCase();
}
const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A term matches at the start of a word.
const termPattern = term => new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(term)}`);

function scoreEntry(entry, patterns, whole) {
  let total = 0;
  let matched = 0;
  for (const pattern of patterns) {
    let points = 0;
    for (const field of entry.fields) if (pattern.test(field.text)) points += field.weight;
    if (points) {
      matched++;
      total += points;
    }
  }
  if (!matched) return 0;
  const keys = entry.keys.map(squash);
  if (whole && keys.includes(whole)) total += 50;
  // A prefix counts once it is most of the name: "butt" is Button, "date" is not Date range.
  else if (whole && keys.some(key => key.startsWith(whole) && whole.length * 3 >= key.length * 2)) total += 10;
  return matched === patterns.length ? total : total * matched / patterns.length / 2;
}

const kindOrder = ['component', 'recipe', 'docs', 'token'];

export function createSlantServer(data) {
  const { registry } = data;
  const components = registry.components ?? [];
  const recipes = registry.recipes ?? [];
  const tokens = registry.tokens ?? [];
  const themes = registry.themes ?? [];
  const docs = registry.docs ?? [];
  const groups = registry.componentGroups?.length ? registry.componentGroups : unique(components.map(component => component.group));
  const themeIds = themes.map(theme => theme.id);
  const categories = unique(tokens.map(token => token.category));
  const exportsOf = component => component.exports?.length ? component.exports : [component.name];
  const pageUrl = slug => docs.find(page => page.slug === slug)?.url ?? `${registry.homepage}/${slug}`;
  const importLine = names => `import { ${names.join(', ')} } from '${registry.package ?? '@tutn/slant'}'`;
  // A token whose values are one per theme, rather than per density or a single value.
  const perTheme = token => Boolean(token.values) && Object.keys(token.values).length > 0 && Object.keys(token.values).every(key => themeIds.includes(key));

  const server = new McpServer(
    { name: 'slant', title: registry.name ?? 'Slant', version: registry.version ?? '0.0.0', description: registry.description, websiteUrl: registry.homepage },
    { instructions },
  );
  const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
  const register = (name, config, handler) => server.registerTool(name, { ...tools[name], ...config, annotations }, handler);

  // Components by squashed name and export; "Tabs.List" and "<Button>" resolve too.
  const byName = new Map();
  for (const component of components) {
    for (const name of [component.name, ...exportsOf(component)]) byName.set(squash(name), component);
  }
  const findComponent = name => byName.get(squash(String(name).split('.')[0]));
  const allNames = components.flatMap(component => [component.name, ...exportsOf(component)]);

  // list_components
  const componentLine = component => {
    const exported = exportsOf(component);
    const extras = [
      exported.length > 1 || exported[0] !== component.name ? `exports ${exported.join(', ')}` : '',
      component.status && component.status !== 'stable' ? component.status : '',
    ].filter(Boolean);
    return `- **${component.name}**${extras.length ? ` (${extras.join('; ')})` : ''}: ${firstSentence(component.description)}`.trimEnd();
  };
  register('list_components', {
    inputSchema: { group: z.string().optional().describe(`A component group: ${groups.join(', ')}.`) },
    outputSchema: {
      package: z.string().optional(), version: z.string().optional(), groups: z.array(z.string()), count: z.number(),
      components: z.array(z.looseObject({ name: z.string(), group: z.string() })),
    },
  }, ({ group }) => {
    let list = components;
    if (group) {
      const wanted = groups.find(name => name.toLowerCase() === group.trim().toLowerCase());
      if (!wanted) return failure(`No component group "${group}". The groups are ${groups.join(', ')}.`);
      list = components.filter(component => component.group === wanted);
    }
    const sections = unique([...groups, ...list.map(component => component.group)])
      .map(name => [name, list.filter(component => component.group === name)])
      .filter(([, inGroup]) => inGroup.length)
      .map(([name, inGroup]) => `## ${name}\n${inGroup.map(componentLine).join('\n')}`);
    const text = blocks([
      `# Slant components (${list.length})`,
      `${code(registry.package)} ${registry.version} · groups: ${groups.join(', ')}`,
      ...sections,
      'Call get_component with a name for its props, usage and source.',
    ]);
    return reply(text, {
      package: registry.package, version: registry.version, groups, count: list.length,
      components: list.map(({ name, group: inGroup, description, exports, docs: page, since, status }) => ({ name, group: inGroup, description, exports, docs: page, since, status })),
    });
  });

  // get_component
  register('get_component', {
    inputSchema: {
      name: z.string().min(1).describe('A component or any of its exports, in any case: Button, button, useToast, Tabs.'),
      include: z.array(z.enum(componentSections)).optional().describe(`The sections to return, all by default: ${componentSections.join(', ')}.`),
    },
    outputSchema: z.looseObject({ name: z.string(), include: z.array(z.string()) }),
  }, async ({ name, include }) => {
    const component = findComponent(name);
    if (!component) {
      return failure(`No Slant component or export named "${name}". Nearest: ${nearest(name, allNames).join(', ')}. Try search, or list_components.`);
    }
    const item = await data.item(component);
    const wanted = new Set(include?.length ? include : componentSections);
    const asked = squash(String(name).split('.')[0]);
    const matched = exportsOf(component).find(exported => squash(exported) === asked && exported !== component.name);
    const exported = item.exports ?? exportsOf(component);
    const { markdown, ...page } = item.docs ?? component.docs ?? {};

    const structured = {
      name: item.name, group: item.group, description: item.description, since: item.since, status: item.status,
      exports: exported, import: item.import ?? importLine(exported), docs: page, include: componentSections.filter(section => wanted.has(section)),
    };
    if (matched) structured.matched = matched;
    const meta = [item.group, item.since && `since ${item.since}`, item.status, page.url && `docs: ${page.url}`].filter(Boolean).join(' · ');
    const parts = [`# ${item.name}`, `${code(structured.import)}\n${meta}`];
    if (matched) parts.push(`${code(matched)} is part of ${item.name}.`);
    parts.push(item.description);

    if (wanted.has('docs')) {
      structured.docs = { ...page, markdown: markdown ?? null };
      if (markdown) parts.push(`## Notes\n\n${markdown}`);
    }
    if (wanted.has('props')) {
      structured.props = item.props ?? {};
      structured.extraProps = item.extraProps ?? [];
      const propsTable = rows => table(['Prop', 'Type', 'Default', 'Description'], rows.map(row => [
        code(row.name), code(row.type), row.required ? 'required' : row.default ? code(row.default) : '', row.description ?? '',
      ]));
      const tables = Object.entries(structured.props).map(([owner, rows]) => `### ${owner}\n\n${rows.length ? propsTable(rows) : 'No props of its own beyond the HTML attributes of its element.'}`);
      if (structured.extraProps.length) tables.push(`### More props (from the docs page)\n\n${propsTable(structured.extraProps)}`);
      parts.push(`## Props\n\n${tables.length ? tables.join('\n\n') : 'No props table; the usage and notes cover it.'}`);
    }
    if (wanted.has('usage')) {
      structured.usage = item.usage ?? null;
      if (item.usage) parts.push(`## Usage\n\n${fence(item.usage, 'tsx')}`);
    }
    if (wanted.has('accessibility')) {
      structured.keyboard = item.keyboard ?? [];
      structured.accessibility = item.accessibility ?? [];
      if (structured.keyboard.length) parts.push(`## Keyboard\n\n${keyboardList(structured.keyboard)}`);
      if (structured.accessibility.length) parts.push(`## Accessibility\n\n${bullets(structured.accessibility)}`);
    }
    if (wanted.has('related')) {
      structured.related = item.related ?? [];
      structured.recipes = item.recipes ?? [];
      const lines = [];
      if (structured.related.length) lines.push(`Components: ${structured.related.join(', ')}`);
      if (structured.recipes.length) lines.push(`Recipes (get_recipe): ${structured.recipes.join(', ')}`);
      if (lines.length) parts.push(`## Related\n\n${lines.join('\n')}`);
    }
    if (wanted.has('styling')) {
      structured.classes = item.classes ?? [];
      structured.tokens = item.tokens ?? [];
      const lines = [];
      if (structured.classes.length) lines.push(`Classes: ${structured.classes.map(code).join(', ')}`);
      if (structured.tokens.length) lines.push(`Tokens: ${structured.tokens.map(code).join(', ')}`);
      if (lines.length) parts.push(`## Styling\n\n${lines.join('\n')}`);
    }
    if (wanted.has('source')) {
      structured.source = item.source ?? null;
      if (item.source?.code) parts.push(`## Source\n\n${code(item.source.path)} · ${item.source.url}\n\n${fence(item.source.code, languageOf(item.source.path))}`);
    }
    return reply(blocks(parts), structured);
  });

  // search
  let index;
  async function buildIndex() {
    const items = await data.items();
    const componentPages = new Set(components.map(component => component.docs?.slug).filter(Boolean));
    const entries = [];
    for (const component of components) {
      const item = items[component.name] ?? {};
      const props = [...Object.values(item.props ?? {}).flat(), ...(item.extraProps ?? [])];
      entries.push({
        kind: 'component', name: component.name, description: component.description, group: component.group, url: component.docs?.url,
        props, keys: [component.name, ...exportsOf(component)], next: call('get_component', { name: component.name }),
        fields: [
          { text: words([component.name, ...exportsOf(component)]), weight: 10 },
          { text: words(props.map(prop => prop.name)), weight: 4 },
          { text: words([component.docs?.title, component.group]), weight: 3 },
          { text: words(component.description), weight: 3 },
          { text: words(item.docs?.description), weight: 2 },
          { text: words([...(item.classes ?? []), ...(item.tokens ?? [])]), weight: 2 },
          { text: words(props.flatMap(prop => [prop.type, prop.description])), weight: 1 },
          { text: words([item.docs?.markdown, item.usage]), weight: 1 },
        ],
      });
    }
    // Pages that document a component count towards it; the rest are their own results.
    const pageTools = { [registry.conventions?.url]: 'get_conventions', [pageUrl('theming')]: 'get_themes', [pageUrl('theme')]: 'get_themes', [pageUrl('tokens')]: 'get_tokens' };
    for (const page of docs.filter(entry => !componentPages.has(entry.slug))) {
      entries.push({
        kind: 'docs', name: page.slug, title: page.title, description: page.description, group: page.group, url: page.url,
        keys: [page.slug, page.title], next: pageTools[page.url] ? call(pageTools[page.url]) : undefined,
        fields: [
          { text: words([page.title, page.slug]), weight: 8 },
          { text: words(page.description), weight: 3 },
          { text: words(page.group), weight: 2 },
        ],
      });
    }
    for (const recipe of recipes) {
      entries.push({
        kind: 'recipe', name: recipe.slug, title: recipe.title, description: recipe.description, category: recipe.category, url: recipe.url,
        swift: recipe.swift?.name, keys: [recipe.slug, recipe.id, recipe.title, recipe.swift?.name].filter(Boolean), next: call('get_recipe', { name: recipe.slug }),
        fields: [
          { text: words([recipe.title, recipe.slug, recipe.id, recipe.swift?.name]), weight: 6 },
          { text: words(recipe.description), weight: 3 },
          { text: words(recipe.components ?? []), weight: 3 },
          { text: words(recipe.category), weight: 2 },
          { text: words([...(recipe.usage ?? []), ...(recipe.keyboard ?? []).flatMap(key => [key.keys, key.does]), ...(recipe.a11y ?? [])]), weight: 1 },
        ],
      });
    }
    for (const token of tokens) {
      entries.push({
        kind: 'token', name: token.name, description: token.description, category: token.category,
        keys: [token.name, token.name.replace(/^--sl-/, '')], next: call('get_tokens', { category: token.category }),
        fields: [
          { text: words(token.name), weight: 10 },
          { text: words(token.description), weight: 3 },
          { text: words(token.category), weight: 3 },
        ],
      });
    }
    return entries;
  }

  register('search', {
    inputSchema: {
      query: z.string().min(1).describe('Words to look for, such as "date picker", "onValueChange" or "--sl-accent".'),
      limit: z.number().int().min(1).max(50).optional().describe('How many matches to return; 10 by default.'),
    },
    outputSchema: {
      query: z.string(), count: z.number(),
      results: z.array(z.looseObject({ kind: z.enum(kindOrder), name: z.string(), score: z.number() })),
    },
  }, async ({ query, limit = 10 }) => {
    index ??= buildIndex().catch(error => {
      index = undefined;
      throw error;
    });
    const entries = await index;
    const all = query.toLowerCase().split(/\s+/).filter(Boolean);
    const terms = all.filter(term => term.length > 1).length ? all.filter(term => term.length > 1) : all;
    const patterns = terms.map(termPattern);
    const whole = squash(query);
    const ranked = entries
      .map(entry => ({ entry, score: scoreEntry(entry, patterns, whole) }))
      .filter(match => match.score > 0)
      .sort((a, b) => b.score - a.score || kindOrder.indexOf(a.entry.kind) - kindOrder.indexOf(b.entry.kind) || a.entry.name.localeCompare(b.entry.name))
      .slice(0, limit);

    const results = ranked.map(({ entry, score }) => {
      const matchedProps = entry.props
        ? unique(entry.props.filter(prop => patterns.some(pattern => pattern.test(words([prop.name, prop.description])))).map(prop => prop.name)).slice(0, 6)
        : undefined;
      return {
        kind: entry.kind, name: entry.name, title: entry.title, description: entry.description,
        group: entry.group, category: entry.category, swift: entry.swift, url: entry.url,
        props: matchedProps?.length ? matchedProps : undefined, score: Math.round(score * 10) / 10, next: entry.next,
      };
    });
    const line = (result, position) => {
      const label = result.kind === 'token' ? code(result.name) : `**${result.title ?? result.name}**`;
      const where = [result.kind, result.group ?? result.category, result.kind === 'recipe' && result.swift ? `SwiftUI ${result.swift}` : ''].filter(Boolean).join(', ');
      const props = result.props ? ` Props: ${result.props.join(', ')}.` : '';
      const next = result.next ? ` → ${showCall(result.next)}` : result.url ? ` → ${result.url}` : '';
      return `${position + 1}. ${label} · ${where}${result.description ? ` — ${firstSentence(result.description)}` : ''}${props}${next}`;
    };
    const text = results.length
      ? `# Search: ${JSON.stringify(query)} (${results.length})\n\n${results.map(line).join('\n')}`
      : `# Search: ${JSON.stringify(query)}\n\nNo matches. Try fewer or shorter words, or list_components.`;
    return reply(text, { query, count: results.length, results });
  });

  // get_conventions
  register('get_conventions', {
    outputSchema: { url: z.string().optional(), markdown: z.string(), usage: z.string().nullable() },
  }, () => {
    const conventions = registry.conventions;
    if (!conventions?.markdown) return failure('This registry has no conventions page.');
    const text = blocks([
      '# Slant conventions',
      conventions.markdown,
      conventions.usage && `## Usage\n\n${fence(conventions.usage, 'tsx')}`,
      conventions.url && `Docs: ${conventions.url}`,
    ]);
    return reply(text, { url: conventions.url, markdown: conventions.markdown, usage: conventions.usage ?? null });
  });

  // get_tokens
  const findTheme = name => themes.find(theme => squash(theme.id) === squash(name) || squash(theme.name) === squash(name));
  const showValues = token => token.value ?? Object.entries(token.values ?? {}).map(([key, value]) => `${key} ${value}`).join(' · ');
  register('get_tokens', {
    inputSchema: {
      theme: z.string().optional().describe(`A theme id, to give only its values: ${themeIds.join(', ')}.`),
      category: z.string().optional().describe(`A token category: ${categories.join(', ')}.`),
    },
    outputSchema: {
      theme: z.string().nullable(), category: z.string().nullable(), categories: z.array(z.string()), count: z.number(),
      tokens: z.array(z.looseObject({ name: z.string(), category: z.string() })),
    },
  }, ({ theme, category }) => {
    const chosen = theme ? findTheme(theme) : undefined;
    if (theme && !chosen) return failure(`No theme "${theme}". The themes are ${themeIds.join(', ')}.`);
    const wantedCategory = category ? categories.find(entry => entry.toLowerCase() === category.trim().toLowerCase()) : undefined;
    if (category && !wantedCategory) return failure(`No token category "${category}". The categories are ${categories.join(', ')}.`);
    const list = tokens
      .filter(token => !wantedCategory || token.category === wantedCategory)
      .map(token => {
        if (!chosen || !perTheme(token)) return token;
        const { values, ...rest } = token;
        return { ...rest, value: values[chosen.id] };
      });
    const sections = unique(list.map(token => token.category)).map(name => {
      const lines = list.filter(token => token.category === name)
        .map(token => `- ${code(token.name)}: ${showValues(token)}${token.description ? ` — ${token.description}` : ''}`);
      return `## ${name}\n${lines.join('\n')}`;
    });
    const heading = ['# Slant tokens', chosen?.name, wantedCategory].filter(Boolean).join(' · ');
    const text = blocks([
      `${heading} (${list.length})`,
      `A \`.slant\` root sets these; read them with \`var()\`, as in \`color: var(--sl-text)\`.${chosen ? '' : ' Per-theme values are listed by theme id.'}`,
      ...sections,
    ]);
    return reply(text, { theme: chosen?.id ?? null, category: wantedCategory ?? null, categories, count: list.length, tokens: list });
  });

  // get_themes
  register('get_themes', {
    outputSchema: {
      count: z.number(), base: z.string().nullable(), themes: z.array(z.looseObject({ id: z.string(), name: z.string() })),
      css: z.string(), themeBuilder: z.string(), docs: z.string(),
    },
  }, () => {
    const base = themes[0];
    const themeTokens = tokens.filter(perTheme);
    const listed = new Set(themeTokens.map(token => token.name));
    // The derived -soft colours are mixed in CSS, so they are not per-theme tokens; the theme entries carry their values.
    const derived = Object.keys(base?.color ?? {}).filter(name => !listed.has(`--sl-${name}`));
    const rows = [
      ['color-scheme', ...themes.map(theme => theme.scheme)],
      ...themeTokens.map(token => [code(token.name), ...themes.map(theme => token.values[theme.id] ?? '')]),
      ...derived.map(name => [`${code(`--sl-${name}`)} (mixed)`, ...themes.map(theme => theme.color[name] ?? '')]),
    ];
    const example = 'my-theme';
    const css = base ? [
      `.slant[data-theme="${example}"] {`,
      `  color-scheme: ${base.scheme};`,
      ...themeTokens.map(token => `  ${token.name}: ${token.values[base.id]};`),
      '}',
    ].join('\n') : '';
    const themeBuilder = pageUrl('theme');
    const theming = pageUrl('theming');
    const text = blocks([
      `# Slant themes (${themes.length})`,
      base && `Set one on a root: \`<Slant theme="${themes[1]?.id ?? base.id}">\`. The outermost root falls back to ${base.name}; a nested root with a theme re-themes its subtree, and one without keeps its parent's.`,
      table(['Token', ...themes.map(theme => `${theme.name} (${theme.id})`)], rows),
      '## Add a theme',
      base && `1. Put a block like this in your own CSS, after \`${registry.package ?? '@tutn/slant'}/styles.css\` and outside any layer (or in one declared after \`slant\`). It starts from ${base.name}; change the values.`,
      css && fence(css, 'css'),
      `2. Point a root at it: \`<Slant data-theme="${example}">\` (the \`theme\` prop is typed to the built-in ids), or \`<div className="slant" data-theme="${example}">\`.`,
      '3. Nothing else: the `-soft` colours are mixed from each tone and the surface, and the scales (space, type, control heights, motion) are the same in every theme.',
      `Build one and check its contrast in the theme builder: ${themeBuilder}. It exports this CSS block, a kit-tokens.json entry and a SwiftUI theme. Docs: ${theming}`,
    ]);
    return reply(text, { count: themes.length, base: base?.id ?? null, themes, css, themeBuilder, docs: theming });
  });

  // get_recipe
  const findRecipe = name => recipes.find(recipe => [recipe.slug, recipe.id, recipe.title, recipe.swift?.name].some(key => key && squash(key) === squash(name)));
  const recipeSummary = recipe => ({
    slug: recipe.slug, id: recipe.id, title: recipe.title, category: recipe.category, description: recipe.description,
    swift: recipe.swift?.name ?? null, components: recipe.components ?? [], url: recipe.url,
  });
  register('get_recipe', {
    inputSchema: {
      name: z.string().optional().describe('A recipe slug, id, title or SwiftUI name, such as buttons-and-badges or ButtonsAndBadges. Leave it out to list them all.'),
      source: z.enum(recipeSources).optional().describe('Which source to include: react (the default), swift, both or none.'),
    },
    outputSchema: {
      count: z.number().optional(),
      recipes: z.array(z.looseObject({ slug: z.string() })).optional(),
      recipe: z.looseObject({ slug: z.string() }).optional(),
    },
  }, async ({ name, source = 'react' }) => {
    if (!name?.trim()) {
      const rows = recipes.map(recipe => [recipe.title, code(recipe.slug), recipe.category, recipe.swift?.name ? code(recipe.swift.name) : '', (recipe.components ?? []).join(', ')]);
      const text = blocks([
        `# Slant recipes (${recipes.length})`,
        'Lab compositions of Slant components, each with a SwiftUI twin. Call get_recipe with a slug for its notes and source.',
        table(['Recipe', 'Slug', 'Category', 'SwiftUI', 'Components'], rows),
      ]);
      return reply(text, { count: recipes.length, recipes: recipes.map(recipeSummary) });
    }
    const entry = findRecipe(name);
    if (!entry) {
      const candidates = recipes.flatMap(recipe => [recipe.slug, recipe.swift?.name]);
      return failure(`No Slant recipe named "${name}". Nearest: ${nearest(name, candidates).join(', ')}. Call get_recipe with no name to list them all.`);
    }
    const item = await data.recipe(entry);
    const { item: _path, $comment: _comment, ...full } = { ...entry, ...item };
    const sources = item.source ?? {};
    const wanted = { react: ['react'], swift: ['swift'], both: ['react', 'swift'], none: [] }[source];
    full.source = Object.fromEntries(wanted.map(kind => [kind, sources[kind] ?? null]));

    const meta = [code(entry.slug), entry.category, entry.since && `since ${entry.since}`, entry.url && `Lab: ${entry.url}`].filter(Boolean).join(' · ');
    const twin = entry.swift?.name ? `SwiftUI twin: ${code(entry.swift.name)}${entry.swift.path ? ` (${entry.swift.path})` : ''}` : '';
    const uses = entry.components?.length ? `Components: ${entry.components.join(', ')} (get_component)${entry.docs ? ` · docs page: ${entry.docs}` : ''}` : '';
    const labels = { react: 'React source', swift: 'SwiftUI source' };
    const sourceParts = wanted.map(kind => {
      const file = sources[kind];
      return file?.code ? `## ${labels[kind]}\n\n${code(file.path)} · ${file.url}\n\n${fence(file.code, languageOf(file.path))}` : `## ${labels[kind]}\n\nNone found.`;
    });
    const text = blocks([
      `# ${entry.title}`,
      [meta, twin, uses].filter(Boolean).join('\n'),
      entry.description,
      entry.usage?.length && `## Usage\n\n${bullets(entry.usage)}`,
      entry.keyboard?.length && `## Keyboard\n\n${keyboardList(entry.keyboard)}`,
      entry.a11y?.length && `## Accessibility\n\n${bullets(entry.a11y)}`,
      ...sourceParts,
    ]);
    return reply(text, { recipe: full });
  });

  return server;
}
