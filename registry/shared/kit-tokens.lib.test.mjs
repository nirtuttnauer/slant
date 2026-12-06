import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as shared from './kit-tokens.lib.mjs';
import * as scripts from '../scripts/kit-tokens.lib.mjs';
import { contrastReport, cssBlock, renderCss, renderSwift, resolveTokens, swiftTheme } from './kit-tokens.lib.mjs';

const source = JSON.parse(await readFile(new URL('./kit-tokens.json', import.meta.url), 'utf8'));
// A theme the way the theme builder makes one: the source's scale, shadows and
// contrast map, with one theme of its own.
const forest = {
  ...source,
  themes: {
    forest: {
      name: 'Forest', scheme: 'dark',
      color: {
        bg: '#0F1A0C', surface: '#162412', 'surface-2': '#1e3019', line: '#2a4023', 'line-strong': '#3b5632', text: '#eef5ea',
        muted: '#9fb598', accent: '#7cc26a', 'accent-text': '#0f1a0c', success: '#8fd3a8', warning: '#f1c27d', danger: '#f0957a',
      },
      radius: { small: 4, medium: 8, large: 12 },
    },
  },
};

test('the scripts module re-exports the shared lib, so the build and the docs page share one copy', () => {
  const exports = new Map(Object.entries(shared));
  assert.deepEqual(Object.keys(scripts).sort(), [...exports.keys()].sort());
  for (const [name, value] of Object.entries(scripts)) assert.equal(value, exports.get(name), name);
});

test('cssBlock renders one theme as a rule, and renderCss is built from it', () => {
  const [theme] = resolveTokens(forest);
  const css = cssBlock('.slant[data-theme="forest"]', theme);
  assert.match(css, /^\.slant\[data-theme="forest"\] \{\n {2}color-scheme: dark;\n {2}--sl-bg: #0f1a0c;\n/);
  assert.match(css, /--sl-radius: 8px;\n {2}--sl-radius-small: 4px;\n {2}--sl-radius-large: 12px;/);
  // The scheme's chart palette closes the block, after the shadows.
  assert.match(css, /--sl-shadow-lg: 0 24px 48px -20px rgb\(0 0 0 \/ 0\.6\);\n {2}--sl-chart-1: #3987e5;\n[\s\S]*--sl-chart-5: #d55181;\n\}$/);
  assert.ok(!cssBlock('.x', { ...theme, chart: undefined }).includes('--sl-chart'), 'Without a palette, the block leaves the chart colours to the parent');
  assert.ok(!css.includes('-soft'), 'Every root mixes the soft colours itself');
  const themes = resolveTokens(source);
  const paper = themes.find(item => item.id === 'paper');
  assert.ok(renderCss(themes, source.scale).includes(cssBlock('.slant[data-theme="paper"]', paper) + '\n'));
  // Without a scheme's shadows, the block leaves them to the parent.
  assert.ok(!cssBlock('.x', { ...theme, shadow: undefined }).includes('--sl-shadow'));
});

test('swiftTheme renders one static theme, and renderSwift is built from it', () => {
  const [theme] = resolveTokens(forest);
  const swift = swiftTheme(theme);
  assert.match(swift, /^ {4}public static let forest = TUTNTheme\(\n {8}background: Color\(hex: 0x0F1A0C\), surface: Color\(hex: 0x162412\)/);
  assert.match(swift, /radius: 8, smallRadius: 4, largeRadius: 12,\n {8}shadow: Color\(hex: 0x000000\), shadowOpacity: 0\.5\)$/);
  const themes = resolveTokens(source);
  assert.ok(renderSwift(themes).startsWith(themes.map(swiftTheme).join('\n\n') + '\n\n'));
});

test('a theme of its own runs through the same contrast gate as the built-in ones', () => {
  const report = contrastReport(forest, resolveTokens(forest));
  const pairs = Object.keys(source.contrast).filter(key => key.includes('/'));
  assert.deepEqual(report.map(entry => entry.pair), pairs);
  assert.ok(report.every(entry => entry.theme === 'forest' && entry.minimum === source.contrast[entry.pair]));
  const dim = { ...forest, themes: { forest: { ...forest.themes.forest, color: { ...forest.themes.forest.color, muted: '#3b5632' } } } };
  const failing = contrastReport(dim, resolveTokens(dim)).filter(entry => !entry.ok).map(entry => entry.pair);
  // A dim muted takes the field edge, mixed from it, down with it.
  assert.deepEqual(failing, ['muted/surface', 'muted/bg', 'line-field/bg', 'line-field/surface', 'line-field/surface-2']);
});
