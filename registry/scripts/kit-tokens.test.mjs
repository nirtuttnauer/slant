import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { blend, contrast, contrastReport, renderCss, renderSwift, renderThemes, replaceBetween, resolveTokens } from './kit-tokens.lib.mjs';

const source = JSON.parse(await readFile(new URL('../shared/kit-tokens.json', import.meta.url), 'utf8'));

test('themes resolve with blended soft colours, and render to CSS, TypeScript and Swift in the expected shapes', () => {
  const themes = resolveTokens(source);
  assert.deepEqual(themes.map(theme => theme.id), ['sage', 'moon', 'ember', 'paper']);
  assert.equal(themes[0].derived['accent-soft'], blend('#abbba1', 0.16, '#171c23'));
  assert.equal(themes[3].derived['danger-soft'], blend('#b5482c', 0.16, '#fcfcf9'));
  const css = renderCss(themes, source.scale);
  // The outermost root is Sage; a nested root without a theme sets no colours, so it inherits.
  assert.match(css, /^:where\(\.slant:not\(\.slant \.slant\)\), \.slant\[data-theme="sage"\] \{\n {2}color-scheme: dark;\n {2}--sl-bg: #11151b;/);
  assert.match(css, /\.slant\[data-theme="paper"\] \{\n {2}color-scheme: light;[^}]*--sl-radius: 12px;[^}]*--sl-radius-large: 16px;[^}]*--sl-shadow-md: 0 16px 32px -16px rgb\(27 31 25 \/ 0\.2\);/);
  assert.match(css, /--sl-shadow-md: 0 16px 32px -16px rgb\(0 0 0 \/ 0\.5\);/);
  // The chart palette follows the scheme: Paper takes the light steps, the dark themes the dark ones.
  assert.match(css, /\.slant\[data-theme="paper"\] \{[^}]*--sl-chart-1: #2a78d6;[^}]*--sl-chart-5: #e87ba4;\n\}/);
  assert.match(css, /\.slant\[data-theme="moon"\] \{[^}]*--sl-chart-1: #3987e5;[^}]*--sl-chart-5: #d55181;\n\}/);
  for (const tone of ['accent', 'success', 'warning', 'danger']) {
    assert.match(css, new RegExp(`--sl-${tone}-soft: color-mix\\(in srgb, var\\(--sl-${tone}\\) 16%, var\\(--sl-surface\\)\\);`));
  }
  assert.match(css, /--sl-space-md: 12px;[\s\S]*--sl-font-size-sm: 12px;[\s\S]*--sl-duration-fast: 150ms;[\s\S]*--sl-ease-out: cubic-bezier\(\.2, \.7, \.2, 1\);[\s\S]*--sl-z-dropdown: 1000;/);
  assert.match(css, /--sl-focus-ring: var\(--sl-focus-ring-width\) solid var\(--sl-accent\);/);
  // Control heights: regular on the outermost root, the others wherever data-density says.
  assert.match(css, /:where\(\.slant:not\(\.slant \.slant\)\), \.slant\[data-density="regular"\], \.slant \[data-density="regular"\] \{\n {2}--sl-control-sm: 28px;\n {2}--sl-control-md: 34px;/);
  assert.match(css, /\.slant\[data-density="comfortable"\], \.slant \[data-density="comfortable"\] \{\n {2}--sl-control-sm: 32px;\n {2}--sl-control-md: 40px;/);
  assert.ok(!css.includes('_note'), 'Notes stay in the JSON');
  assert.ok(!css.includes('--kit-'), 'Only --sl-* tokens');
  const ts = renderThemes(themes);
  assert.match(ts, /^export const themes: readonly Theme\[\] = \[\n {2}\{ id: 'sage', name: 'Sage', accent: '#abbba1', bg: '#11151b', dark: true \},/);
  assert.match(ts, /\{ id: 'paper', name: 'Paper', accent: '#4f6443', bg: '#f4f4ef', dark: false \},\n\]\n$/);
  const swift = renderSwift(themes);
  assert.match(swift, /public static let moon = TUTNTheme\(\n {8}background: Color\(hex: 0x0E1220\)/);
  assert.match(swift, /radius: 14, smallRadius: 8, largeRadius: 20,\n {8}shadow: Color\(hex: 0x000000\), shadowOpacity: 0\.5\)/);
  assert.match(swift, /shadow: Color\(hex: 0x1B1F19\), shadowOpacity: 0\.2\)/);
  assert.match(swift, /danger: Color\(hex: 0xB5482C\),\n {8}chart: \[Color\(hex: 0x2A78D6\), Color\(hex: 0xEB6834\), Color\(hex: 0x1BAF7A\), Color\(hex: 0xEDA100\), Color\(hex: 0xE87BA4\)\],/);
  assert.match(swift, /public static let all: \[\(name: String, theme: TUTNTheme\)\] = \[\("Sage", \.sage\), \("Moon", \.moon\), \("Ember", \.ember\), \("Paper", \.paper\)\]/);
});

test('marked regions are replaced in place and bad sources are refused', () => {
  const text = 'before\n/* a */\nold\n/* b */\nafter';
  assert.equal(replaceBetween(text, '/* a */', '/* b */', 'new\n'), 'before\n/* a */\nnew\n/* b */\nafter');
  assert.throws(() => replaceBetween('nothing', '/* a */', '/* b */', ''), /Markers/);
  assert.throws(() => resolveTokens({ themes: { x: { name: 'X', color: { bg: 'red' }, radius: {} } } }), /6-digit hex/);
});

test('the contrast gate measures WCAG ratios and every shipped theme passes it', () => {
  assert.equal(Math.round(contrast('#000000', '#ffffff')), 21);
  assert.equal(Math.round(contrast('#777777', '#ffffff') * 10) / 10, 4.5);
  const report = contrastReport(source, resolveTokens(source));
  assert.ok(report.length >= 24);
  assert.deepEqual(report.filter(entry => !entry.ok), []);
});
