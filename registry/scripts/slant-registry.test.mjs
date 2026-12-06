import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { slantComponents } from '../shared/slant-components.mjs';
import { kitRepo, kitWebSource } from '../shared/kit.mjs';
import { slantRepo } from '../shared/slant-paths.mjs';
import { buildSlantRegistry, markdownFromJsx, parseCss, registryFiles } from './slant-registry.lib.mjs';

// One build for the whole file: it compiles the package's TypeScript program.
const { registry, items, recipes } = await buildSlantRegistry();

test('every registry component has an item, in registry order, and registry.json lists them all', () => {
  assert.deepEqual(Object.keys(items), slantComponents.map(component => component.name));
  assert.deepEqual(registry.components.map(({ name, group, since, status, exports }) => ({ name, group, since, status, exports })),
    slantComponents.map(({ name, group, since, status, exports }) => ({ name, group, since, status, exports: [...exports] })));
  for (const entry of registry.components) {
    assert.equal(entry.item, `r/${entry.name}.json`);
    assert.equal(entry.docs.url, `https://tutn.io/lab/slant/docs/${entry.docs.slug}`);
    assert.ok(entry.description, `${entry.name} has a description`);
    assert.ok(items[entry.name].source?.code, `${entry.name} has its source`);
  }
});

test("Button's item carries its props, usage, docs, tokens and source", () => {
  const button = items.Button;
  assert.equal(button.import, "import { Button } from '@tutn/slant'");
  assert.ok(button.props.Button.some(prop => prop.name === 'variant' && prop.default?.startsWith("'secondary'")));
  assert.ok(button.extraProps.some(prop => prop.name === 'type'));
  assert.match(button.usage, /^import \{ Button \} from '@tutn\/slant'\n/);
  assert.match(button.docs.markdown, /`loading` is not `disabled`/);
  assert.ok(button.classes.includes('sl-btn'));
  assert.ok(button.tokens.includes('--sl-accent') && button.tokens.every(name => name.startsWith('--sl-')));
  assert.deepEqual(button.tokens, [...button.tokens].sort());
  assert.equal(button.source.path, 'react/src/primitives/Button.tsx');
  assert.match(button.source.code, /export const Button = forwardRef/);
  assert.ok(button.recipes.includes('buttons-and-badges'));
  assert.ok(button.keyboard.some(entry => entry.keys === 'Enter / Space'));
  // The page's demo is the buttons recipe; the dialog recipe links to Dialog's own page.
  assert.ok(!button.keyboard.some(entry => entry.keys === 'Escape'));
  assert.ok(!button.accessibility.some(line => /dialog/i.test(line)));
  assert.ok(!button.recipes.includes('dialog'));
  assert.ok(items.Dialog.recipes.includes('dialog'));
});

test('a component sharing a file gets only its own classes, and a hook rides along without a table', () => {
  assert.deepEqual(items.Stack.classes, ['sl-stack']);
  assert.deepEqual(items.Row.classes, ['sl-row']);
  assert.deepEqual(items.Toast.exports, ['ToastProvider', 'Toaster', 'Toast', 'useToast']);
  assert.ok(!('useToast' in items.Toast.props));
  assert.ok(items.Stack.related.includes('Row') && !items.Stack.related.includes('Stack'));
});

test('recipes point at their React and SwiftUI sources', () => {
  assert.equal(registry.recipes.length, Object.keys(recipes).length);
  for (const recipe of registry.recipes) {
    assert.ok(recipe.react, `${recipe.slug} has a React file`);
    assert.ok(recipes[recipe.slug].source.react.code, `${recipe.slug} has React source`);
    assert.match(recipe.swift.path, /^swift\/TUTNKit\/Sources\/TUTNKit\/.+\.swift$/);
  }
  assert.ok(recipes['buttons-and-badges'].components.includes('Badge'));
});

test('GitHub source links resolve to the relocated files in this repository', async () => {
  assert.equal(slantRepo, kitWebSource);
  const sources = [
    ...Object.values(items).map(item => item.source),
    ...Object.values(recipes).flatMap(recipe => Object.values(recipe.source)),
  ].filter(Boolean);
  for (const source of sources) {
    const path = source.url.replace(`${kitRepo}/blob/main/`, '');
    assert.ok(/^(react|recipes|swift|docs)\//.test(path), source.url);
    assert.equal(await readFile(new URL(`../../${source.path}`, import.meta.url), 'utf8'), source.code, source.url);
  }
});

test('conventions, themes and tokens come through', () => {
  assert.match(registry.conventions.markdown, /^### State$/m);
  assert.ok(registry.conventions.usage.includes('onValueChange'));
  assert.deepEqual(registry.themes.map(theme => theme.id), ['sage', 'moon', 'ember', 'paper']);
  assert.equal(Object.keys(registry.themes[0].color).length, 17);
  assert.equal(registry.tokens.find(token => token.name === '--sl-line-field').category, 'color');
  const bg = registry.tokens.find(token => token.name === '--sl-bg');
  assert.equal(bg.category, 'color');
  assert.deepEqual(Object.keys(bg.values), ['sage', 'moon', 'ember', 'paper']);
  assert.deepEqual(Object.keys(registry.tokens.find(token => token.name === '--sl-control-md').values), ['compact', 'regular', 'comfortable']);
  assert.equal(registry.tokens.find(token => token.name === '--sl-space-md').value, '12px');
});

test('the files are stable JSON with no timestamps', () => {
  const files = registryFiles({ registry, items, recipes });
  assert.equal(files.size, 1 + Object.keys(items).length + Object.keys(recipes).length);
  assert.equal(files.get('r/Button.json'), `${JSON.stringify(items.Button, null, 2)}\n`);
  assert.doesNotMatch(files.get('registry.json'), /20\d\d-\d\d-\d\dT/);
});

test('notes JSX turns into Markdown', () => {
  const markdown = markdownFromJsx(`<>
    <h3>State</h3>
    <p>Pass <code>value</code> and <strong>a handler</strong>, see <a href="/lab/slant/docs/tokens">Tokens</a>{' '}
      or <em>not</em>: <code>&lt;Slant messages=&#123;x&#125;&gt;</code> {dynamic} {'{ id }'}.</p>
    <ul><li>One</li><li>Two <code>sm</code></li></ul>
    <pre><code>{\`.a {
  color: red;
}\`}</code></pre>
  </>`);
  assert.equal(markdown, [
    '### State',
    'Pass `value` and **a handler**, see [Tokens](https://tutn.io/lab/slant/docs/tokens) or *not*: `<Slant messages={x}>` { id }.',
    '- One\n- Two `sm`',
    '```\n.a {\n  color: red;\n}\n```',
  ].join('\n\n'));
});

test('the CSS walker reaches rules inside layers and media queries', () => {
  const { rules, keyframes } = parseCss('@layer base, slant;\n@layer slant { .sl-a { color: var(--sl-text); } @media (x) { .sl-b { gap: 1px } } @keyframes sl-k { to { opacity: 1 } } }');
  assert.deepEqual(rules.map(rule => rule.selector), ['.sl-a', '.sl-b']);
  assert.ok(keyframes.has('sl-k'));
});
