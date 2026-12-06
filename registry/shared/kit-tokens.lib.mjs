// Pure helpers for Slant's tokens: resolve the theme JSON, render the CSS,
// TypeScript and Swift regions, swap a marked region in a file, and measure
// contrast. No Node APIs, so the build (scripts/build_kit_tokens.mjs, through
// scripts/kit-tokens.lib.mjs) and the theme builder docs page
// (src/lab/docs/pages/theme.tsx) run the same maths.
//
//   node --test shared/kit-tokens.lib.test.mjs scripts/kit-tokens.test.mjs

export const colorNames = ['bg', 'surface', 'surface-2', 'line', 'line-strong', 'text', 'muted', 'accent', 'accent-text', 'success', 'warning', 'danger'];
const swiftNames = {
  bg: 'background', surface: 'surface', 'surface-2': 'surfaceRaised', line: 'line', 'line-strong': 'lineStrong', text: 'text', muted: 'muted',
  accent: 'accent', 'accent-text': 'accentText', success: 'success', warning: 'warning', danger: 'danger',
};

export const hexToRgb = hex => {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map(character => character + character).join('') : value;
  return [0, 2, 4].map(offset => Number.parseInt(full.slice(offset, offset + 2), 16));
};
const toHex = rgb => '#' + rgb.map(channel => Math.round(Math.max(0, Math.min(255, channel))).toString(16).padStart(2, '0')).join('');

// sRGB blend of `amount` of A over B, as color-mix(in srgb, A amount, B) does.
export const blend = (a, amount, b) => toHex(hexToRgb(a).map((channel, index) => channel * amount + hexToRgb(b)[index] * (1 - amount)));

// The tones with a tinted `-soft` background, mixed into the surface.
export const softTones = ['accent', 'success', 'warning', 'danger'];
// A text field's edge, `field-mix` of the way from line-strong to muted: a
// hairline that still holds 3:1 on every ground a field sits on (WCAG 1.4.11).
const fieldMixOf = scale => scale?.['field-mix'] ?? 65;
// Offsets and blur of the three shadow steps; colour and strength come from the scheme.
const shadowShapes = { sm: '0 1px 2px', md: '0 16px 32px -16px', lg: '0 24px 48px -20px' };

// Theme JSON → one object per theme with every colour resolved to hex, the
// derived soft colours, its radii, and its scheme's shadows and chart palette.
export function resolveTokens(source) {
  const mix = (source.scale?.['soft-mix'] ?? 16) / 100;
  const fieldMix = fieldMixOf(source.scale) / 100;
  return Object.entries(source.themes).map(([id, theme]) => {
    for (const name of colorNames) if (!/^#[0-9a-f]{6}$/i.test(theme.color[name] ?? '')) throw new Error(`Theme ${id} needs a 6-digit hex for ${name}.`);
    const color = Object.fromEntries(colorNames.map(name => [name, theme.color[name].toLowerCase()]));
    const shadow = source.shadow?.[theme.scheme];
    const chart = source.chart?.[theme.scheme];
    for (const hex of chart ?? []) if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`The ${theme.scheme} chart palette needs 6-digit hexes.`);
    return {
      id, name: theme.name, scheme: theme.scheme, color,
      derived: {
        ...Object.fromEntries(softTones.map(tone => [`${tone}-soft`, blend(color[tone], mix, color.surface)])),
        'line-field': blend(color.muted, fieldMix, color['line-strong']),
      },
      radius: { small: theme.radius.small, medium: theme.radius.medium, large: theme.radius.large ?? theme.radius.medium },
      shadow: shadow ? { color: shadow.color.toLowerCase(), opacity: shadow.opacity } : undefined,
      chart: chart?.map(hex => hex.toLowerCase()),
    };
  });
}

const rgbOf = hex => hexToRgb(hex).join(' ');
// One resolved theme as a CSS rule for `selector`: color-scheme, the colours,
// the radii, and the shadows when the theme has them. The soft colours are not
// in it: every .slant root mixes those from the colours it ends up with.
export const cssBlock = (selector, theme) => [
  `${selector} {`,
  `  color-scheme: ${theme.scheme};`,
  ...colorNames.map(name => `  --sl-${name}: ${theme.color[name]};`),
  `  --sl-radius: ${theme.radius.medium}px;`,
  `  --sl-radius-small: ${theme.radius.small}px;`,
  `  --sl-radius-large: ${theme.radius.large}px;`,
  ...(theme.shadow ? Object.entries(shadowShapes).map(([step, shape]) =>
    `  --sl-shadow-${step}: ${shape} rgb(${rgbOf(theme.shadow.color)} / ${theme.shadow.opacity[step]});`) : []),
  ...(theme.chart ?? []).map((hex, index) => `  --sl-chart-${index + 1}: ${hex};`),
  '}',
].join('\n');

const px = value => `${value}px`;
const declarations = (prefix, values, unit = px) =>
  Object.entries(values).filter(([key]) => !key.startsWith('_')).map(([key, value]) => `  --sl-${prefix}-${key}: ${unit(value)};`);
const controls = heights => declarations('control', heights);

// The token rules. Theme colours, radii and shadows go on the outermost root
// (Sage by default) and on each data-theme; a nested root without a theme sets
// none, so it inherits its parent's. The scales and the soft colours derived
// from the theme sit on every root. Control heights follow data-density on a
// root or on any element inside one.
export function renderCss(themes, scale) {
  const mix = scale?.['soft-mix'] ?? 16;
  const rules = [
    cssBlock(`:where(.slant:not(.slant .slant)), .slant[data-theme="${themes[0].id}"]`, themes[0]),
    ...themes.slice(1).map(theme => cssBlock(`.slant[data-theme="${theme.id}"]`, theme)),
  ];
  if (scale) {
    rules.push([
      '.slant {',
      ...softTones.map(tone => `  --sl-${tone}-soft: color-mix(in srgb, var(--sl-${tone}) ${mix}%, var(--sl-surface));`),
      `  --sl-line-field: color-mix(in srgb, var(--sl-muted) ${fieldMixOf(scale)}%, var(--sl-line-strong));`,
      ...declarations('space', scale.space),
      ...declarations('font-size', scale['font-size']),
      ...declarations('duration', scale.duration, value => `${value}ms`),
      ...declarations('ease', scale.ease, value => value),
      ...declarations('z', scale.z, value => String(value)),
      `  --sl-focus-ring-width: ${px(scale.focus.width)};`,
      `  --sl-focus-ring-offset: ${px(scale.focus.offset)};`,
      '  --sl-focus-ring: var(--sl-focus-ring-width) solid var(--sl-accent);',
      `  --sl-disabled-opacity: ${scale['disabled-opacity']};`,
      `  --sl-radius-full: ${px(scale['radius-full'])};`,
      '}',
    ].join('\n'));
    const { regular, ...others } = scale.control;
    rules.push([':where(.slant:not(.slant .slant)), .slant[data-density="regular"], .slant [data-density="regular"] {', ...controls(regular), '}'].join('\n'));
    for (const [density, heights] of Object.entries(others)) {
      rules.push([`.slant[data-density="${density}"], .slant [data-density="${density}"] {`, ...controls(heights), '}'].join('\n'));
    }
  } else {
    rules.push(`.slant {\n  --sl-accent-soft: color-mix(in srgb, var(--sl-accent) ${mix}%, var(--sl-surface));\n}`);
  }
  return rules.join('\n') + '\n';
}

// The package's `themes` list (packages/slant/src/theme.ts): id, name, the accent and background, and the scheme.
export function renderThemes(themes) {
  return ['export const themes: readonly Theme[] = [',
    ...themes.map(theme => `  { id: '${theme.id}', name: '${theme.name}', accent: '${theme.color.accent}', bg: '${theme.color.bg}', dark: ${theme.scheme === 'dark'} },`),
    ']', ''].join('\n');
}

const swiftHex = hex => `Color(hex: 0x${hex.slice(1).toUpperCase()})`;
// One resolved theme as a static TUTNTheme, indented for the inside of the struct or an extension.
export const swiftTheme = theme => [
  `    public static let ${theme.id} = TUTNTheme(`,
  `        background: ${swiftHex(theme.color.bg)}, surface: ${swiftHex(theme.color.surface)}, surfaceRaised: ${swiftHex(theme.color['surface-2'])},`,
  `        line: ${swiftHex(theme.color.line)}, lineStrong: ${swiftHex(theme.color['line-strong'])}, text: ${swiftHex(theme.color.text)}, muted: ${swiftHex(theme.color.muted)},`,
  `        accent: ${swiftHex(theme.color.accent)}, accentText: ${swiftHex(theme.color['accent-text'])},`,
  `        success: ${swiftHex(theme.color.success)}, warning: ${swiftHex(theme.color.warning)}, danger: ${swiftHex(theme.color.danger)},`,
  `        chart: [${(theme.chart ?? []).map(swiftHex).join(', ')}],`,
  `        radius: ${theme.radius.medium}, smallRadius: ${theme.radius.small}, largeRadius: ${theme.radius.large},`,
  `        shadow: ${swiftHex(theme.shadow?.color ?? '#000000')}, shadowOpacity: ${theme.shadow?.opacity.md ?? 0.5})`,
].join('\n');

// The static themes inside `public struct TUTNTheme`, in its existing layout.
export function renderSwift(themes) {
  return themes.map(swiftTheme).join('\n\n') + '\n\n' +
    `    public static let all: [(name: String, theme: TUTNTheme)] = [${themes.map(theme => `("${theme.name}", .${theme.id})`).join(', ')}]\n`;
}
export { swiftNames };

// Replaces what lies between two marker lines, keeping the markers.
export function replaceBetween(text, start, end, body) {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from + start.length);
  if (from < 0 || to < 0) throw new Error(`Markers ${start} … ${end} not found.`);
  const head = text.slice(0, from + start.length);
  return `${head}\n${body}${text.slice(to)}`;
}
export function between(text, start, end) {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from + start.length);
  if (from < 0 || to < 0) throw new Error(`Markers ${start} … ${end} not found.`);
  return text.slice(from + start.length + 1, to);
}

// WCAG 2 contrast ratio between two hex colours.
export function contrast(a, b) {
  const luminance = hex => {
    const [r, g, b] = hexToRgb(hex).map(channel => channel / 255).map(value => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// Every theme against every "a/b" minimum in the source's contrast map.
export function contrastReport(source, themes) {
  const pairs = Object.entries(source.contrast ?? {}).filter(([pair]) => pair.includes('/'));
  return themes.flatMap(theme => pairs.map(([pair, minimum]) => {
    const [a, b] = pair.split('/');
    const ratio = contrast(theme.color[a] ?? theme.derived[a], theme.color[b] ?? theme.derived[b]);
    return { theme: theme.id, pair, ratio: Math.round(ratio * 100) / 100, minimum, ok: ratio >= minimum };
  }));
}
