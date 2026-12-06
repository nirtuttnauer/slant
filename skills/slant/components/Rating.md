# Rating

A row of slanted pixels to rate with: a radiogroup whose arrows set the rating as they move (Left and Right swap under RTL), Home and End jump, and a click on the current mark clears it. Hovering previews a rating. Read-only, it is a picture of the rating with no buttons.

```tsx
import { Rating } from '@tutn/slant'
```

- Group: forms. Since 0.5.0, stable.
- Docs: [Rating](https://tutn.io/lab/slant/docs/rating)
- Source: [react/src/forms/Rating.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/forms/Rating.tsx)

## Usage

```tsx
import { Field, Rating } from '@tutn/slant'

// Controlled: pass value and onValueChange. 0 means not rated.
const [score, setScore] = useState(0)
<Rating value={score} onValueChange={setScore} label="Handoff quality" />

// Uncontrolled: it keeps its own value from defaultValue; max sets the number of marks.
<Rating defaultValue={3} max={10} size="sm" label="Priority" />

// Read-only: a picture of the score, read as "Rated 4 of 5".
<Rating value={4} readOnly />

// In a form, inside a Field: the label names the radiogroup, and a name submits the number.
<Field required invalid={score === 0}>
  <Field.Label>How was the handoff?</Field.Label>
  <Rating value={score} onValueChange={setScore} name="score" />
  <Field.Error>Pick a score.</Field.Error>
</Field>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Rating`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | — | The rating, from 0 (none) to `max`. Pass it to control the rating; leave it out to let it keep its own. |
| `defaultValue` | `number` | `0` | The rating an uncontrolled control starts at. |
| `onValueChange` | `(value: number) => void` | — | Called with the new rating when a click or an arrow key sets it; 0 when a click on the current mark clears it. |
| `max` | `number` | `5` | How many marks. |
| `label` | `string` | — | The radiogroup's accessible name. A Field's label names it instead, through aria-labelledby. |
| `readOnly` | `boolean` | — | Shows the rating as a picture (role="img", read as "Rated 4 of 5") with no buttons. |
| `disabled` | `boolean` | — | Dims the marks and ignores input. A disabled rating is not submitted with its form. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | The marks' size: 10, 14 or 18px. |
| `name` | `string` | — | Submits the rating with a form: a hidden input with this name carries the number. |
| `form` | `string` | — | The id of the form the hidden input belongs to, when the rating sits outside it. |
| `required` | `boolean` | — | Marks the radiogroup required (aria-required). |
| `invalid` | `boolean` | — | Marks the radiogroup invalid (aria-invalid). |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref reach the root: the radiogroup, or the role="img" element when read-only. |

## Notes

### Keyboard

The rating is a radiogroup with one tab stop: the chosen mark, or the first while nothing is chosen. The arrow keys move and set the rating as they go, as a radio group's do (Left and Right swap under right-to-left text), and Home and End jump to the lowest and highest. Space or a click on the current mark clears the rating to 0. Each mark is named from `messages.ratingValue`, "3 of 5"; a pointer hovering the marks previews the rating it would set.

### Read-only and forms

Read-only, the rating is one element with `role="img"` named from `messages.rated` ("Rated 4 of 5"), and no buttons; a fractional value fills the whole marks below it. With a `name`, a hidden input carries the number (also when read-only; not when disabled). Inside a [Field](https://tutn.io/lab/slant/docs/field), the field's label names the radiogroup through aria-labelledby, its description and error describe it, and `required` and `invalid` set aria-required and aria-invalid.

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.

## Styles

Classes: `sl-rating`, `sl-rating-item`, `sl-rating-mark`.

Tokens its styles read: `--sl-accent`, `--sl-control-md`, `--sl-control-sm`, `--sl-disabled-opacity`, `--sl-duration-fast`, `--sl-ease-out`, `--sl-muted`, `--sl-radius-small`, `--sl-rating-item`, `--sl-rating-mark`, `--sl-slant`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
