# ThemeSelector

A grid of theme swatches backed by native radios, so the arrow keys move the choice and forms submit it. Each swatch is a nested `.slant[data-theme]`, so it paints itself with its own theme's tokens: the background, an accent pixel and a surface bar, at that theme's radius.

```tsx
import { ThemeSelector } from '@tutn/slant'
```

- Group: forms. Since 0.5.0, stable.
- Docs: [Theme selector](https://tutn.io/lab/slant/docs/theme-selector)
- Source: [react/src/forms/ThemeSelector.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/ThemeSelector.tsx)

## Usage

```tsx
import { Field, Slant, ThemeSelector, type ThemeId } from '@tutn/slant'

// Controlled: pass value and onValueChange, which gets the theme's id.
const [theme, setTheme] = useState<ThemeId>('moon')
<ThemeSelector value={theme} onValueChange={setTheme} />
<Slant theme={theme}>…</Slant>

// Uncontrolled: it starts on the nearest root's theme (or defaultValue), and a
// form submits the chosen id under its name.
<form>
  <ThemeSelector name="theme" size="sm" />
</form>

// In a Field, the field's label names the group.
<Field>
  <Field.Label>Editor theme</Field.Label>
  <ThemeSelector themes={themes.filter(theme => theme.dark)} />
  <Field.Description>Dark themes only.</Field.Description>
</Field>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `ThemeSelector`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `ThemeId` | — | The chosen theme. Pass it to control the selector; leave it out to let the selector keep its own. |
| `defaultValue` | `ThemeId` | `the nearest Slant root's theme, else 'sage'` | The theme an uncontrolled selector starts on. |
| `onValueChange` | `(theme: ThemeId) => void` | — | Called with the theme's id when a click or an arrow key chooses one. |
| `themes` | `readonly Theme[]` | `all four: Sage, Moon, Ember and Paper` | The themes offered, in order. |
| `label` | `string` | `messages.theme` | The group's accessible name. Inside a Field, the field's label names it instead. |
| `name` | `string` | `generated` | The radios' name, which a form submits the chosen id under. |
| `form` | `string` | — | The id of the form the radios belong to, when the selector sits outside it. |
| `disabled` | `boolean` | — | Disables every option. |
| `size` | `'sm' \| 'md'` | `'md'` | `md` fills its row with 44px-high tiles; `sm` hugs its 32px tiles, for a settings row. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | The ref, className, style and other attributes go on the radiogroup <div>. |

## Notes

The options are native radios in a `radiogroup` named by `label` (“Theme” by default, from `messages.theme`), or by a [Field](https://tutn.io/lab/slant/docs/field)’s label. Tab reaches the chosen theme, the arrow keys move the choice, and a form submits the chosen id. Each radio is named by its theme’s name; the swatch is decoration.

Each swatch is a nested `.slant` element with its theme’s `data-theme`, so it reads that theme’s own `--sl-bg`, `--sl-accent`, `--sl-surface` and radius, and stays true when the tokens change. The ring around the chosen swatch and the focus ring use the selector’s own theme.

## Keyboard

| Keys | Does |
| --- | --- |
| ← / → / ↑ / ↓ | moves the previewed theme |
| Tab | reaches the density list and Use |

## Accessibility

- Each swatch is labelled by its theme name; the checked radio repeats the ring.
- The result announces through a status region.

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.
- [Slant](Slant.md): The themed root.

## Styles

Classes: `sl-theme-input`, `sl-theme-name`, `sl-theme-option`, `sl-theme-selector`, `sl-theme-swatch`, `sl-theme-swatch-bar`, `sl-theme-swatch-pixel`.

Tokens its styles read: `--sl-accent`, `--sl-bg`, `--sl-disabled-opacity`, `--sl-duration-fast`, `--sl-focus-ring`, `--sl-focus-ring-offset`, `--sl-font-size-sm`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius-small`, `--sl-slant`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface`, `--sl-text`, `--sl-theme-selector-count`, `--sl-theme-selector-focus`, `--sl-theme-selector-ring`, `--sl-theme-selector-tile`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
