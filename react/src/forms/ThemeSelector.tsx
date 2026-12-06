import { forwardRef, useId, type CSSProperties, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { FieldReset, useControllableState, useFieldControl, useSlant } from '../internal'
import { themes as slantThemes, type Theme, type ThemeId } from '../theme'

export type ThemeSelectorProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The chosen theme. Pass it to control the selector; leave it out to let the selector keep its own. */
  value?: ThemeId
  /**
   * The theme an uncontrolled selector starts on.
   * @default the nearest Slant root's theme, else 'sage'
   */
  defaultValue?: ThemeId
  /** Called with the theme's id when a click or an arrow key chooses one. */
  onValueChange?: (theme: ThemeId) => void
  /**
   * The themes offered, in order.
   * @default all four: Sage, Moon, Ember and Paper
   */
  themes?: readonly Theme[]
  /**
   * The group's accessible name. Inside a Field, the field's label names it instead.
   * @default messages.theme
   */
  label?: string
  /**
   * The radios' name, which a form submits the chosen id under.
   * @default generated
   */
  name?: string
  /** The id of the form the radios belong to, when the selector sits outside it. */
  form?: string
  /** Disables every option. */
  disabled?: boolean
  /**
   * `md` fills its row with 44px-high tiles; `sm` hugs its 32px tiles, for a settings row.
   * @default 'md'
   */
  size?: 'sm' | 'md'
}

// A grid of theme swatches backed by native radios, so the arrow keys move the
// choice and forms submit it. Each swatch is a nested `.slant[data-theme]`, so
// it paints itself with its own theme's tokens: the background, an accent
// pixel and a surface bar, at that theme's radius.
export const ThemeSelector = forwardRef<HTMLDivElement, ThemeSelectorProps>(function ThemeSelector({
  value, defaultValue, onValueChange, themes = slantThemes, label, name, form, disabled, size = 'md', className, style, ...rest
}, ref) {
  const { theme: rootTheme, messages } = useSlant()
  const generated = useId()
  const group = name ?? generated
  const [chosen, setChosen] = useControllableState<ThemeId>({ value, defaultValue: defaultValue ?? rootTheme ?? 'sage', onChange: onValueChange })
  // A group control: a Field's label names it through aria-labelledby, and its
  // description, error and states reach the radiogroup rather than a radio.
  const field = useFieldControl({ ...rest, disabled }, { group: true })

  // One row: a column per theme (there are four at most).
  return <div role="radiogroup" aria-label={label ?? messages.theme} {...rest} ref={ref} className={cx('sl-theme-selector', className)} data-size={size}
    style={{ '--sl-theme-selector-count': themes.length, ...style } as CSSProperties}
    aria-labelledby={field.labelledBy} aria-describedby={field.describedBy} aria-invalid={field.invalid || undefined}
    aria-required={field.required || undefined} aria-disabled={field.disabled || undefined}>
    <FieldReset>
      {themes.map(theme => {
        const checked = theme.id === chosen
        return <label key={theme.id} className="sl-theme-option" data-checked={checked ? '' : undefined} data-disabled={field.disabled ? '' : undefined}>
          <input type="radio" className="sl-theme-input" name={group} form={form} value={theme.id} checked={checked} disabled={field.disabled}
            onChange={() => setChosen(theme.id)} />
          <span className="slant sl-theme-swatch" data-theme={theme.id} aria-hidden="true">
            <span className="sl-theme-swatch-pixel" />
            <span className="sl-theme-swatch-bar" />
          </span>
          <span className="sl-theme-name">{theme.name}</span>
        </label>
      })}
    </FieldReset>
  </div>
})
