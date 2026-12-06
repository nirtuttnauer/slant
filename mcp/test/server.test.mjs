// Calls every tool of the Slant MCP server over stdio, against the bundled
// registry (packages/slant-mcp/data, written by npm run build:registry).
//
//   npm test -w packages/slant-mcp
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { connect, registry, textOf } from './helpers.mjs';

let session;
const call = (name, args = {}) => session.client.callTool({ name, arguments: args });

before(async () => {
  session = await connect();
});
after(() => session?.close());

describe('tools/list', () => {
  test('lists the seven tools, each read-only with input and output schemas', async () => {
    const { tools } = await session.client.listTools();
    assert.deepEqual(tools.map(tool => tool.name).sort(), ['get_component', 'get_conventions', 'get_recipe', 'get_themes', 'get_tokens', 'list_components', 'search']);
    for (const tool of tools) {
      assert.ok(tool.title, `${tool.name} has a title`);
      assert.ok(tool.description.length > 40, `${tool.name} has a description`);
      assert.equal(tool.inputSchema.type, 'object');
      assert.equal(tool.outputSchema?.type, 'object', `${tool.name} has an output schema`);
      assert.equal(tool.annotations?.readOnlyHint, true);
    }
  });

  test('names the server slant, at the registry version', () => {
    const info = session.client.getServerVersion();
    assert.equal(info.name, 'slant');
    assert.equal(info.version, registry.version);
    assert.match(session.client.getInstructions(), /get_conventions/);
  });
});

describe('list_components', () => {
  test('lists every component in the registry', async () => {
    const result = await call('list_components');
    assert.equal(result.isError, undefined);
    assert.equal(result.structuredContent.count, registry.components.length);
    assert.deepEqual(result.structuredContent.components.map(component => component.name), registry.components.map(component => component.name));
    assert.match(textOf(result), /\*\*Button\*\*/);
  });

  test('filters by group, in any case', async () => {
    const result = await call('list_components', { group: 'Controls' });
    const names = result.structuredContent.components.map(component => component.name);
    assert.ok(names.includes('Switch'));
    assert.ok(!names.includes('Button'));
    assert.ok(result.structuredContent.components.every(component => component.group === 'controls'));
  });

  test('an unknown group is an error that lists the groups', async () => {
    const result = await call('list_components', { group: 'widgets' });
    assert.equal(result.isError, true);
    assert.match(textOf(result), /primitives/);
  });
});

describe('get_component', () => {
  test('Button comes with its props, usage and source', async () => {
    const result = await call('get_component', { name: 'Button' });
    const button = result.structuredContent;
    assert.equal(button.name, 'Button');
    assert.equal(button.import, "import { Button } from '@tutn/slant'");
    const props = button.props.Button.map(prop => prop.name);
    for (const prop of ['variant', 'size', 'tone', 'loading', 'asChild']) assert.ok(props.includes(prop), `Button has ${prop}`);
    assert.match(button.usage, /<Button/);
    assert.match(button.source.path, /react\/src\/primitives\/Button\.tsx$/);
    assert.match(button.source.code, /forwardRef/);
    assert.ok(button.docs.url.endsWith('/lab/slant/docs/button'));
    const text = textOf(result);
    for (const heading of ['# Button', '## Props', '## Usage', '## Source']) assert.ok(text.includes(heading), `has ${heading}`);
    assert.match(text, /\| `variant` \|/);
    assert.match(text, /```tsx\n/);
  });

  test('takes any export in any case', async () => {
    const toast = await call('get_component', { name: 'useToast' });
    assert.equal(toast.structuredContent.name, 'Toast');
    assert.equal(toast.structuredContent.matched, 'useToast');
    assert.match(textOf(toast), /`useToast` is part of Toast/);
    const button = await call('get_component', { name: 'button' });
    assert.equal(button.structuredContent.name, 'Button');
    const part = await call('get_component', { name: 'Tabs.List' });
    assert.equal(part.structuredContent.name, 'Tabs');
  });

  test('include limits the sections', async () => {
    const result = await call('get_component', { name: 'Switch', include: ['props'] });
    assert.deepEqual(result.structuredContent.include, ['props']);
    assert.ok(result.structuredContent.props.Switch);
    assert.equal(result.structuredContent.source, undefined);
    assert.equal(result.structuredContent.usage, undefined);
    assert.ok(!textOf(result).includes('## Source'));
  });

  test('an unknown name is an error with the nearest names', async () => {
    const result = await call('get_component', { name: 'Buton' });
    assert.equal(result.isError, true);
    assert.match(textOf(result), /No Slant component or export named "Buton"/);
    assert.match(textOf(result), /Nearest: .*Button/);
  });
});

describe('search', () => {
  test('"date" finds DatePicker, then Calendar', async () => {
    const result = await call('search', { query: 'date' });
    const components = result.structuredContent.results.filter(entry => entry.kind === 'component');
    assert.equal(components[0]?.name, 'DatePicker', 'DatePicker, whose name holds the query, is the first component');
    const calendar = components.find(entry => entry.name === 'Calendar');
    assert.deepEqual(calendar?.next, { tool: 'get_component', arguments: { name: 'Calendar' } });
    assert.match(textOf(result), /\*\*Calendar\*\*/);
  });

  test('an exact name ranks first', async () => {
    const component = await call('search', { query: 'Button' });
    assert.deepEqual([component.structuredContent.results[0].kind, component.structuredContent.results[0].name], ['component', 'Button']);
    const token = await call('search', { query: '--sl-bg' });
    assert.deepEqual([token.structuredContent.results[0].kind, token.structuredContent.results[0].name], ['token', '--sl-bg']);
  });

  test('finds recipes, docs pages and props', async () => {
    const recipe = await call('search', { query: 'command palette' });
    assert.ok(recipe.structuredContent.results.some(entry => entry.kind === 'recipe' && entry.name === 'command-bar'));
    const page = await call('search', { query: 'conventions' });
    assert.ok(page.structuredContent.results.some(entry => entry.kind === 'docs' && entry.next?.tool === 'get_conventions'));
    const prop = await call('search', { query: 'onCheckedChange' });
    const toggle = prop.structuredContent.results.find(entry => entry.name === 'Switch');
    assert.ok(toggle?.props?.includes('onCheckedChange'));
  });

  test('respects the limit, and says when nothing matches', async () => {
    const limited = await call('search', { query: 'a b c d e', limit: 3 });
    assert.ok(limited.structuredContent.results.length <= 3);
    const none = await call('search', { query: 'zzqxv' });
    assert.equal(none.structuredContent.count, 0);
    assert.match(textOf(none), /No matches/);
  });
});

describe('get_conventions', () => {
  test('returns the conventions page with the state names', async () => {
    const result = await call('get_conventions');
    assert.match(result.structuredContent.markdown, /onValueChange/);
    assert.match(textOf(result), /onValueChange/);
    assert.match(textOf(result), /onCheckedChange/);
    assert.equal(result.structuredContent.url, registry.conventions.url);
  });
});

describe('get_tokens', () => {
  test('lists every token, --sl-bg among them', async () => {
    const result = await call('get_tokens');
    assert.equal(result.structuredContent.count, registry.tokens.length);
    assert.ok(result.structuredContent.tokens.some(token => token.name === '--sl-bg'));
    assert.match(textOf(result), /`--sl-bg`/);
  });

  test('narrows to a theme and a category', async () => {
    const result = await call('get_tokens', { theme: 'Moon', category: 'color' });
    const bg = result.structuredContent.tokens.find(token => token.name === '--sl-bg');
    assert.equal(result.structuredContent.theme, 'moon');
    assert.equal(bg.value, registry.tokens.find(token => token.name === '--sl-bg').values.moon);
    assert.ok(result.structuredContent.tokens.every(token => token.category === 'color'));
  });

  test('an unknown theme or category is an error', async () => {
    assert.equal((await call('get_tokens', { theme: 'forest' })).isError, true);
    assert.equal((await call('get_tokens', { category: 'sizes' })).isError, true);
  });
});

describe('get_themes', () => {
  test('returns the four themes, a CSS block and the theme builder', async () => {
    const result = await call('get_themes');
    const { themes, css, themeBuilder } = result.structuredContent;
    assert.deepEqual(themes.map(theme => theme.id), ['sage', 'moon', 'ember', 'paper']);
    assert.match(css, /^\.slant\[data-theme="my-theme"\] \{\n {2}color-scheme: dark;\n {2}--sl-bg: #[0-9a-f]{6};/);
    assert.equal(themeBuilder, 'https://tutn.io/lab/slant/docs/theme');
    const text = textOf(result);
    assert.match(text, /```css\n\.slant\[data-theme=/);
    assert.ok(text.includes('https://tutn.io/lab/slant/docs/theme'));
    assert.match(text, /\| `--sl-bg` \| #/);
  });
});

describe('get_recipe', () => {
  test('with no name, lists every recipe with its SwiftUI twin', async () => {
    const result = await call('get_recipe');
    const { recipes } = result.structuredContent;
    assert.equal(recipes.length, registry.recipes.length);
    assert.ok(recipes.every(recipe => recipe.swift), 'every recipe has a Swift name');
    assert.equal(recipes.find(recipe => recipe.slug === 'buttons-and-badges').swift, 'ButtonsAndBadges');
    assert.match(textOf(result), /`ButtonsAndBadges`/);
  });

  test('finds one by slug, id, title or Swift name, with its source', async () => {
    for (const name of ['buttons-and-badges', 'buttons', 'Buttons & badges', 'ButtonsAndBadges']) {
      const result = await call('get_recipe', { name });
      assert.equal(result.structuredContent.recipe.slug, 'buttons-and-badges', name);
    }
    const react = await call('get_recipe', { name: 'ButtonsAndBadges' });
    assert.match(react.structuredContent.recipe.source.react.code, /@tutn\/slant|Button/);
    assert.match(textOf(react), /## React source/);
    const swift = await call('get_recipe', { name: 'buttons-and-badges', source: 'swift' });
    assert.match(swift.structuredContent.recipe.source.swift.code, /struct ButtonsAndBadges/);
    assert.match(textOf(swift), /```swift\n/);
  });

  test('an unknown recipe is an error with the nearest names', async () => {
    const result = await call('get_recipe', { name: 'buttons and badgers' });
    assert.equal(result.isError, true);
    assert.match(textOf(result), /buttons-and-badges/);
  });
});
