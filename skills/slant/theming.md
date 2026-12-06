# Theming Slant

Four themes (Sage, Moon, Ember, Paper), how to switch them, and how to add your own. Docs: [Theming](https://tutn.io/lab/slant/docs/theming).

A theme is a set of `--sl-*` values on `.slant[data-theme]`: the colours, three corner radii, three shadows, and the `color-scheme` that native scrollbars and form controls follow. Components read only the tokens, so a theme restyles everything at once.

## The root

```tsx
import { Slant, themes } from '@tutn/slant'

// The theme is a data attribute on the root; a nested root with a theme
// re-themes its subtree, and one without keeps its parent's.
<Slant theme="moon">
  <Dashboard />
  <Slant theme="paper"><Invoice /></Slant>
</Slant>

// Direction, density and Slant's own strings, for everything inside.
<Slant theme="paper" dir="rtl" density="comfortable" messages={{ dismiss: 'סגירה' }}>
  <App />
</Slant>

// `themes` lists the built-in themes for a switcher: id, name, accent, bg, dark.
themes.map(theme => theme.id) // ['sage', 'moon', 'ember', 'paper']
```

### `<Slant>` props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `theme` | `ThemeId` | — | The theme for this subtree. A nested root without one keeps its parent's theme; the outermost root falls back to Sage. |
| `dir` | `Direction` | — | Text direction for the subtree. Inherited from the parent root, else from the document. |
| `density` | `Density` | `'regular'` | Control heights for the subtree: compact, regular or comfortable. Inherited from the parent root. |
| `messages` | `Partial<SlantMessages>` | — | Replaces any of Slant's built-in English strings; merged over the parent root's. |
| `as` | `'div' \| 'section' \| 'article' \| 'main' \| 'aside' \| 'span'` | `'div'` | The element to render. |

The root hands its settings to everything inside through React context. A nested root inherits `theme`, `dir` and `density` unless it sets its own, and its `messages` merge over its parent's. Overlays such as Menu render outside your tree in a host that carries the same theme, direction and density.

## Built-in themes

Sage (`sage`, dark), Moon (`moon`, dark), Ember (`ember`, dark) and Paper (`paper`, light). Sage is the default: the outermost root without a `theme` uses it. The `themes` export lists them for a switcher.

|  | Sage | Moon | Ember | Paper |
| --- | --- | --- | --- | --- |
| id | `sage` | `moon` | `ember` | `paper` |
| Scheme | dark | dark | dark | light |
| `--sl-bg` | `#11151b` | `#0e1220` | `#1a1310` | `#f4f4ef` |
| `--sl-surface` | `#171c23` | `#151a2b` | `#221915` | `#fcfcf9` |
| `--sl-surface-2` | `#1f252e` | `#1d2338` | `#2c211b` | `#eeeee8` |
| `--sl-line` | `#2a313b` | `#283049` | `#3a2c24` | `#e2e2da` |
| `--sl-line-strong` | `#3a424e` | `#39425f` | `#4d3a2f` | `#cfd0c6` |
| `--sl-text` | `#f1f3f5` | `#eef1ff` | `#f7ede6` | `#1b1f19` |
| `--sl-muted` | `#99a3b1` | `#9aa3c4` | `#bba596` | `#5f645b` |
| `--sl-accent` | `#abbba1` | `#9db4ff` | `#f1b38a` | `#4f6443` |
| `--sl-accent-text` | `#11151b` | `#0e1220` | `#1a1310` | `#fcfcf9` |
| `--sl-success` | `#8fd3a8` | `#8fd3a8` | `#8fd3a8` | `#287a4c` |
| `--sl-warning` | `#f1c27d` | `#f1c27d` | `#f1c27d` | `#9c6210` |
| `--sl-danger` | `#f0957a` | `#f0957a` | `#f0957a` | `#b5482c` |
| `--sl-accent-soft` | `#2f3537` | `#2b334d` | `#433228` | `#e0e4dc` |
| `--sl-success-soft` | `#2a3938` | `#29383f` | `#33372d` | `#dae7dd` |
| `--sl-warning-soft` | `#3a3731` | `#383538` | `#433426` | `#ede3d4` |
| `--sl-danger-soft` | `#3a2f31` | `#382e38` | `#432d25` | `#f1dfd8` |
| `--sl-line-field` | `#78818e` | `#7881a1` | `#958072` | `#868a80` |
| Radius small / medium / large | 6px / 10px / 14px | 8px / 14px / 20px | 2px / 4px / 6px | 7px / 12px / 16px |
| Shadow colour, opacity sm / md / lg | `#000000`, 0.3 / 0.5 / 0.6 | `#000000`, 0.3 / 0.5 / 0.6 | `#000000`, 0.3 / 0.5 / 0.6 | `#1b1f19`, 0.08 / 0.2 / 0.26 |

## Add a theme

Declare its tokens in your own stylesheet and set `data-theme="custom"` on the root yourself; the `theme` prop is typed to the built-in ids. Slant's rules are in `@layer slant`, so yours win without extra specificity. This is every variable a theme sets, with Sage's values to start from:

```css
.slant[data-theme="custom"] {
  color-scheme: dark;
  --sl-bg: #11151b;
  --sl-surface: #171c23;
  --sl-surface-2: #1f252e;
  --sl-line: #2a313b;
  --sl-line-strong: #3a424e;
  --sl-text: #f1f3f5;
  --sl-muted: #99a3b1;
  --sl-accent: #abbba1;
  --sl-accent-text: #11151b;
  --sl-success: #8fd3a8;
  --sl-warning: #f1c27d;
  --sl-danger: #f0957a;
  --sl-radius: 10px;
  --sl-radius-small: 6px;
  --sl-radius-large: 14px;
  --sl-shadow-sm: 0 1px 2px rgb(0 0 0 / 0.3);
  --sl-shadow-md: 0 16px 32px -16px rgb(0 0 0 / 0.5);
  --sl-shadow-lg: 0 24px 48px -20px rgb(0 0 0 / 0.6);
  --sl-chart-1: #3987e5;
  --sl-chart-2: #d95926;
  --sl-chart-3: #199e70;
  --sl-chart-4: #c98500;
  --sl-chart-5: #d55181;
}
```

Set `--sl-font-sans` and `--sl-font-mono` on the root to use your own faces. Keep text readable: `--sl-text` and `--sl-muted` on `--sl-bg` and `--sl-surface`, and `--sl-accent-text` on `--sl-accent`, need enough contrast.

The [Theme builder](https://tutn.io/lab/slant/docs/theme) does this in the browser: start from a built-in theme or your own colours, watch real components restyle, check contrast, and export the CSS block, a `kit-tokens.json` entry or a SwiftUI theme.

## Tokens

Every `--sl-*` variable the stylesheet declares, by category. Docs: [Tokens](https://tutn.io/lab/slant/docs/tokens). Set the theme colours, radii, shadows and fonts; density moves the control heights through the root. `--sl-tone`, `--sl-tone-soft` and `--sl-tone-text` are internal: `tone` sets them through `data-tone`.

### Color

| Token | Value | What it drives |
| --- | --- | --- |
| `--sl-bg` | per theme, see [Built-in themes](#built-in-themes) | Page background, inputs, the command bar, loader stages |
| `--sl-surface` | per theme, see [Built-in themes](#built-in-themes) | Cards and menus |
| `--sl-surface-2` | per theme, see [Built-in themes](#built-in-themes) | Secondary buttons, selected tabs and options, tracks |
| `--sl-line` | per theme, see [Built-in themes](#built-in-themes) | Hairlines and dividers |
| `--sl-line-strong` | per theme, see [Built-in themes](#built-in-themes) | Borders of controls |
| `--sl-text` | per theme, see [Built-in themes](#built-in-themes) | Text |
| `--sl-muted` | per theme, see [Built-in themes](#built-in-themes) | Secondary text, hints, labels |
| `--sl-accent` | per theme, see [Built-in themes](#built-in-themes) | Primary buttons, selection, the slanted pixel |
| `--sl-accent-text` | per theme, see [Built-in themes](#built-in-themes) | Text on an accent, success, warning or danger fill |
| `--sl-success` | per theme, see [Built-in themes](#built-in-themes) | Done states |
| `--sl-warning` | per theme, see [Built-in themes](#built-in-themes) | Attention states |
| `--sl-danger` | per theme, see [Built-in themes](#built-in-themes) | Errors, failures and destructive actions |
| `--sl-chart-1` | per theme, see [Built-in themes](#built-in-themes) |  |
| `--sl-chart-2` | per theme, see [Built-in themes](#built-in-themes) |  |
| `--sl-chart-3` | per theme, see [Built-in themes](#built-in-themes) |  |
| `--sl-chart-4` | per theme, see [Built-in themes](#built-in-themes) |  |
| `--sl-chart-5` | per theme, see [Built-in themes](#built-in-themes) |  |
| `--sl-accent-soft` | `color-mix(in srgb, var(--sl-accent) 16%, var(--sl-surface))` |  |
| `--sl-success-soft` | `color-mix(in srgb, var(--sl-success) 16%, var(--sl-surface))` |  |
| `--sl-warning-soft` | `color-mix(in srgb, var(--sl-warning) 16%, var(--sl-surface))` |  |
| `--sl-danger-soft` | `color-mix(in srgb, var(--sl-danger) 16%, var(--sl-surface))` |  |
| `--sl-line-field` | `color-mix(in srgb, var(--sl-muted) 65%, var(--sl-line-strong))` | The edge of text fields: Input, Textarea, Select, TagInput, TimeField, InputGroup, ShortcutRecorder, PromptInput and MarkdownEditor. It holds 3:1 on bg, surface and surface-2 |

### Radius

| Token | Value | What it drives |
| --- | --- | --- |
| `--sl-radius` | per theme, see [Built-in themes](#built-in-themes) |  |
| `--sl-radius-small` | per theme, see [Built-in themes](#built-in-themes) |  |
| `--sl-radius-large` | per theme, see [Built-in themes](#built-in-themes) |  |
| `--sl-radius-full` | `999px` | Pills and round marks |

### Shadow

| Token | Value |
| --- | --- |
| `--sl-shadow-sm` | per theme, see [Built-in themes](#built-in-themes) |
| `--sl-shadow-md` | per theme, see [Built-in themes](#built-in-themes) |
| `--sl-shadow-lg` | per theme, see [Built-in themes](#built-in-themes) |

### Space

| Token | Value | What it drives |
| --- | --- | --- |
| `--sl-space-3xs` | `2px` | Gaps and padding |
| `--sl-space-2xs` | `4px` | Gaps and padding |
| `--sl-space-xs` | `6px` | Gaps and padding |
| `--sl-space-sm` | `8px` | Gaps and padding |
| `--sl-space-md` | `12px` | Gaps and padding |
| `--sl-space-lg` | `16px` | Gaps and padding |
| `--sl-space-xl` | `24px` | Gaps and padding |
| `--sl-space-2xl` | `32px` | Gaps and padding |

### Font-size

| Token | Value | What it drives |
| --- | --- | --- |
| `--sl-font-size-xs` | `11px` | Labels (xs) up to stat values (2xl) |
| `--sl-font-size-sm` | `12px` | Labels (xs) up to stat values (2xl) |
| `--sl-font-size-md` | `13px` | Labels (xs) up to stat values (2xl) |
| `--sl-font-size-lg` | `14px` | Labels (xs) up to stat values (2xl) |
| `--sl-font-size-xl` | `18px` | Labels (xs) up to stat values (2xl) |
| `--sl-font-size-2xl` | `22px` | Labels (xs) up to stat values (2xl) |

### Duration

| Token | Value | What it drives |
| --- | --- | --- |
| `--sl-duration-fast` | `150ms` | Presses and hovers (fast) up to draws and grows (slower) |
| `--sl-duration-base` | `200ms` | Presses and hovers (fast) up to draws and grows (slower) |
| `--sl-duration-slow` | `300ms` | Presses and hovers (fast) up to draws and grows (slower) |
| `--sl-duration-slower` | `600ms` | Presses and hovers (fast) up to draws and grows (slower) |

### Ease

| Token | Value | What it drives |
| --- | --- | --- |
| `--sl-ease-out` | `cubic-bezier(.2, .7, .2, 1)` | out for entrances and indicators, in-out for moves |
| `--sl-ease-in-out` | `cubic-bezier(.4, 0, .2, 1)` | out for entrances and indicators, in-out for moves |

### Z

| Token | Value | What it drives |
| --- | --- | --- |
| `--sl-z-dropdown` | `1000` | z-index of menus, sticky bars, overlays, dialogs, toasts and tooltips |
| `--sl-z-sticky` | `1100` | z-index of menus, sticky bars, overlays, dialogs, toasts and tooltips |
| `--sl-z-overlay` | `1200` | z-index of menus, sticky bars, overlays, dialogs, toasts and tooltips |
| `--sl-z-modal` | `1300` | z-index of menus, sticky bars, overlays, dialogs, toasts and tooltips |
| `--sl-z-toast` | `1400` | z-index of menus, sticky bars, overlays, dialogs, toasts and tooltips |
| `--sl-z-tooltip` | `1500` | z-index of menus, sticky bars, overlays, dialogs, toasts and tooltips |

### Focus

| Token | Value | What it drives |
| --- | --- | --- |
| `--sl-focus-ring-width` | `2px` |  |
| `--sl-focus-ring-offset` | `2px` |  |
| `--sl-focus-ring` | `var(--sl-focus-ring-width) solid var(--sl-accent)` | The keyboard focus outline on every Slant control |

### Other

| Token | Value | What it drives |
| --- | --- | --- |
| `--sl-disabled-opacity` | `0.55` | Disabled and loading controls |
| `--sl-font-sans` | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` | Body text (the site sets Inter here) |
| `--sl-font-mono` | `ui-monospace, "SF Mono", "SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace` | Labels, numbers, code |
| `--sl-slant` | `skewX(9deg)` | The slanted pixel's transform, matching the TUTN logo |

### Control

| Token | Value |
| --- | --- |
| `--sl-control-sm` | compact `26px` · regular `28px` · comfortable `32px` |
| `--sl-control-md` | compact `32px` · regular `34px` · comfortable `40px` |
| `--sl-control-lg` | compact `38px` · regular `40px` · comfortable `46px` |
