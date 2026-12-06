// Tests for scripts/build_slant_skills.mjs: the renderers against a small
// inline registry, then the whole skill against the real one.
//
//   node --test scripts/slant-skills.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  cell, code, fence, firstSentence, loadSkillData, marketplaceFile, mirrorDir, pluginFile, renderMirror, renderOutputs, renderPropsTable, renderSkill, skillDir,
} from './build_slant_skills.mjs';

const origin = 'https://tutn.io';
const docs = slug => `${origin}/lab/slant/docs/${slug}`;
const component = (name, group, slug, title, description) => ({
  name, group, description, docs: { slug, title, url: docs(slug) }, since: '0.1.0', status: 'stable', exports: [name], item: `r/${name}.json`,
});
const item = (name, extra = {}) => ({
  name, exports: [name], import: `import { ${name} } from '@tutn/slant'`, docs: { slug: 'x', title: name, url: docs(name.toLowerCase()), markdown: '' },
  props: { [name]: [] }, extraProps: [], usage: null, keyboard: [], accessibility: [], related: [], recipes: [], classes: [], tokens: [],
  source: { path: `react/src/primitives/${name}.tsx`, url: `https://github.com/nirtuttnauer/slant/blob/main/react/src/primitives/${name}.tsx` },
  ...extra,
});

// A registry in the shape scripts/slant-registry.lib.mjs returns, cut down to three components.
const fixture = {
  registry: {
    name: 'Slant', package: '@tutn/slant', version: '9.9.9', license: 'MIT',
    description: 'One set of tokens, two platforms.', homepage: `${origin}/lab/slant/docs`,
    repository: 'https://github.com/nirtuttnauer/slant', source: 'https://github.com/nirtuttnauer/slant/tree/main/react',
    urls: { registry: `${origin}/kit/registry.json`, stylesheet: `${origin}/kit/slant.css`, tokens: `${origin}/kit/tokens.json`, skill: `${origin}/kit/skills/slant/SKILL.md` },
    componentGroups: ['primitives', 'controls'],
    components: [
      component('Slant', 'primitives', 'theming', 'Theming', 'The themed root. Everything inside reads its tokens.'),
      component('Button', 'primitives', 'button', 'Button', 'A button with variants, tones and sizes.'),
      component('Switch', 'controls', 'switch', 'Switch', 'An on/off toggle.'),
    ],
    docs: ['getting-started', 'conventions', 'theming', 'theme', 'tokens', 'mcp'].map(slug => ({ slug, title: slug, group: 'Start', description: `About ${slug}.`, url: docs(slug) })),
    recipes: [{ slug: 'switches', title: 'Switches', description: 'Settings rows.', url: `${origin}/lab/switches`, swift: { name: 'SettingsSwitches' } }],
    conventions: { url: docs('conventions'), markdown: '## State\n\nSee [Theming](/lab/slant/docs/theming).', usage: '<Switch defaultChecked aria-label="Auto-save" />' },
    themes: [
      { id: 'sage', name: 'Sage', scheme: 'dark', color: { bg: '#11151b', accent: '#abbba1' }, radius: { small: 6, medium: 10, large: 14 }, shadow: { color: '#000000', opacity: { sm: 0.3, md: 0.5, lg: 0.6 } } },
      { id: 'paper', name: 'Paper', scheme: 'light', color: { bg: '#f4f4ef', accent: '#4f6443' }, radius: { small: 7, medium: 12, large: 16 }, shadow: { color: '#1b1f19', opacity: { sm: 0.08, md: 0.2, lg: 0.26 } } },
    ],
    tokens: [
      { name: '--sl-bg', category: 'color', values: { sage: '#11151b', paper: '#f4f4ef' } },
      { name: '--sl-accent', category: 'color', values: { sage: '#abbba1', paper: '#4f6443' } },
      { name: '--sl-control-md', category: 'control', values: { compact: '32px', regular: '34px', comfortable: '40px' } },
      { name: '--sl-slant', category: 'other', value: 'skewX(9deg)', description: 'The slanted pixel.' },
    ],
  },
  items: {
    Slant: item('Slant', { props: { Slant: [{ name: 'theme', type: "'sage' | 'paper'", description: 'The theme.' }] }, usage: '<Slant theme="paper" />' }),
    Button: item('Button', {
      props: { Button: [
        { name: 'variant', type: "'primary' | 'secondary' | 'ghost'", default: "'secondary'", description: 'How loud it is.' },
        { name: 'tone', type: 'Tone', description: 'What it means.' },
        { name: 'asChild', type: 'boolean', description: 'Render the child.' },
      ] },
      extraProps: [{ name: 'type', type: "'button' | 'submit'", default: "'button'", description: 'Never submits by accident.' }],
      usage: '<Button variant="primary">Deploy</Button>', related: ['Switch'], classes: ['sl-btn'], tokens: ['--sl-accent'],
      keyboard: [{ keys: 'Enter / Space', does: 'presses it' }], accessibility: ['Icon-only buttons need a label.'],
    }),
    Switch: item('Switch', {
      props: { Switch: [{ name: 'label', type: 'string', required: true, description: 'The accessible name | never shown.' }] },
      recipes: ['switches'],
    }),
  },
  recipes: {},
  pkg: { private: true, exports: { '.': './dist/index.js', './styles.css': './dist/slant.css' }, peerDependencies: { react: '^18.2.0 || ^19.0.0' } },
};

const frontmatter = text => {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  assert.ok(match, 'SKILL.md starts with frontmatter');
  return Object.fromEntries(match[1].split('\n').filter(line => /^\w+:/.test(line)).map(line => {
    const [, key, value] = /^(\w+):\s*(.*)$/.exec(line);
    return [key, value.startsWith('"') ? JSON.parse(value) : value];
  }));
};

// Relative Markdown links from `path`, resolved against the skill folder.
const localLinks = (path, text) => [...text.matchAll(/\]\(([^)\s#]+)(#[^)]*)?\)/g)]
  .map(match => match[1]).filter(href => !/^[a-z]+:/.test(href))
  .map(href => posix.normalize(posix.join(posix.dirname(path), href)));

// The cells of a table row, split on pipes that are not escaped.
const cells = row => row.replace(/^\|\s*|\s*\|$/g, '').split(/(?<!\\)\|/).map(value => value.trim());

test('the Markdown helpers escape what would break a table or a fence', () => {
  assert.equal(cell("'a' | 'b'"), "'a' \\| 'b'");
  assert.equal(cell('one\n  two'), 'one two');
  assert.equal(code('a`b'), '`` a`b ``');
  assert.equal(fence('```js\nx\n```', 'md'), '````md\n```js\nx\n```\n````');
  assert.equal(firstSentence('A button. It has tones.'), 'A button.');
  assert.equal(firstSentence('Use e.g. this one. More.'), 'Use e.g. this one.');
});

test('SKILL.md has the frontmatter that makes it trigger', () => {
  const skill = renderSkill(fixture);
  const meta = frontmatter(skill.get('SKILL.md'));
  assert.equal(meta.name, 'slant');
  for (const phrase of ['@tutn/slant', 'Slant', '--sl-*', 'React', 'Sage and Paper']) assert.ok(meta.description.includes(phrase), `description mentions ${phrase}`);
  assert.ok(meta.description.length <= 1024, 'description fits the 1024-character limit');
  assert.equal(meta.license, 'MIT');
});

test('one component file per registry component, each linked from SKILL.md, and every local link resolves', () => {
  const skill = renderSkill(fixture);
  const components = [...skill.keys()].filter(path => path.startsWith('components/'));
  assert.deepEqual(components, fixture.registry.components.map(entry => `components/${entry.name}.md`));
  const index = skill.get('SKILL.md');
  for (const path of components) assert.ok(index.includes(`](${path})`), `SKILL.md links ${path}`);
  for (const [path, text] of skill) for (const target of localLinks(path, text)) assert.ok(skill.has(target), `${path} links ${target}, which exists`);
  // Root-relative links in the registry's Markdown point at the site.
  assert.match(index, /\[Theming\]\(https:\/\/tutn\.io\/lab\/slant\/docs\/theming\)/);
  assert.match(index, /^### State$/m, 'borrowed headings sit under the section');
});

test('props tables escape pipes in types and descriptions, and mark required props', () => {
  const button = renderSkill(fixture).get('components/Button.md');
  const row = button.split('\n').find(line => line.startsWith('| `variant`'));
  assert.ok(row, 'Button has a variant row');
  assert.equal(row, "| `variant` | `'primary' \\| 'secondary' \\| 'ghost'` | `'secondary'` | How loud it is. |");
  assert.equal(cells(row).length, 4);
  assert.match(button, /### More props, from the docs page\n\n\| Prop \| Type \| Default \| Description \|/);
  assert.match(button, /\[Switch\]\(Switch\.md\): An on\/off toggle\./);
  assert.match(button, /- Source: \[react\/src\/primitives\/Button\.tsx\]\(https:\/\/github\.com\/.*\/blob\/main\/react\/src\/primitives\/Button\.tsx\)/);
  assert.ok(!button.includes('```tsx\nexport'), 'links to the source instead of copying it');
  const label = renderPropsTable(fixture.items.Switch.props.Switch).split('\n')[2];
  assert.deepEqual(cells(label), ['`label`', '`string`', '**required**', 'The accessible name \\| never shown.']);
  assert.match(renderSkill(fixture).get('components/Switch.md'), /SwiftUI twin: `SettingsSwitches`/);
});

test('theming.md lists the themes, the root props, a theme block and every token by category', () => {
  const theming = renderSkill(fixture).get('theming.md');
  assert.match(theming, /\| `--sl-accent` \| `#abbba1` \| `#4f6443` \|/);
  assert.match(theming, /\| Radius small \/ medium \/ large \| 6px \/ 10px \/ 14px \| 7px \/ 12px \/ 16px \|/);
  assert.match(theming, /\.slant\[data-theme="custom"\] \{\n {2}color-scheme: dark;\n {2}--sl-bg: #11151b;\n {2}--sl-accent: #abbba1;\n\}/);
  assert.match(theming, /### Color[\s\S]*### Control[\s\S]*### Other/);
  assert.match(theming, /compact `32px` · regular `34px` · comfortable `40px`/);
  assert.match(theming, /https:\/\/tutn\.io\/lab\/slant\/docs\/theme\b/);
});

test('files.txt lists every mirrored file and nothing else, and the plugin carries the registry version', () => {
  const skill = renderSkill(fixture);
  const mirror = renderMirror(skill);
  const listed = mirror.get('files.txt').trimEnd().split('\n');
  assert.deepEqual(listed, [...mirror.keys()].filter(path => path !== 'files.txt'));
  for (const path of listed) assert.equal(mirror.get(path), skill.get(path));
  const outputs = renderOutputs(fixture);
  assert.equal(outputs.get(`${mirrorDir}/SKILL.md`), outputs.get(`${skillDir}/SKILL.md`));
  const plugin = JSON.parse(outputs.get(pluginFile));
  assert.equal(plugin.name, 'slant');
  assert.equal(plugin.version, '9.9.9');
  assert.equal(plugin.license, 'MIT');
  const marketplace = JSON.parse(outputs.get(marketplaceFile));
  assert.equal(marketplace.name, 'tutn');
  assert.deepEqual(marketplace.plugins.map(entry => [entry.name, entry.source]), [['slant', './plugins/slant']]);
});

test('the real registry renders a file per component, a short SKILL.md, and the same output twice', async () => {
  const data = await loadSkillData(fileURLToPath(new URL('../..', import.meta.url)));
  const skill = renderSkill(data);
  // The skill on disk and its mirror are what this renders (npm run check:skills says the same).
  for (const [path, text] of skill) assert.equal(await readFile(new URL(`../../${skillDir}/${path}`, import.meta.url), 'utf8'), text, `${skillDir}/${path} is current`);
  assert.match(skill.get('setup.md'), /import '@tutn\/slant\/styles\.css'/);
  const names = data.registry.components.map(entry => entry.name);
  assert.deepEqual([...skill.keys()].filter(path => path.startsWith('components/')), names.map(name => `components/${name}.md`));
  const index = skill.get('SKILL.md');
  for (const name of names) assert.ok(index.includes(`](components/${name}.md)`), `SKILL.md links ${name}`);
  assert.ok(index.split('\n').length < 500, 'SKILL.md stays under 500 lines');
  assert.equal(frontmatter(index).name, 'slant');
  for (const [path, text] of skill) for (const target of localLinks(path, text)) assert.ok(skill.has(target), `${path} links ${target}, which exists`);
  const again = renderOutputs(data);
  assert.deepEqual([...renderOutputs(data)], [...again], 'deterministic');
});
