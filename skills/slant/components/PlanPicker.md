# PlanPicker

A list of plans as radio cards: a RadioGroup with variant="card", each plan an item with its note as the description and its price at the inline end. Native radios, so arrow keys move between plans and forms submit the chosen id out of the box. The ref and other attributes reach the radiogroup.

```tsx
import { PlanPicker } from '@tutn/slant'
```

- Group: data. Since 0.1.0, stable.
- Docs: [Plan picker](https://tutn.io/lab/slant/docs/plan-picker)
- Source: [react/src/data/PlanPicker.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/PlanPicker.tsx)

## Usage

```tsx
import { Field, PlanPicker } from '@tutn/slant'

const plans = [
  { id: 'solo', name: 'Solo', price: 'Free', note: 'One workspace' },
  { id: 'studio', name: 'Studio', price: '$12', period: '/mo', note: 'Unlimited workspaces' },
]

// Controlled.
<PlanPicker plans={plans} value={plan} onValueChange={setPlan} label="Choose a plan" />

// Uncontrolled: the picker keeps its own choice, and the form submits it as "plan".
<PlanPicker plans={plans} defaultValue="studio" name="plan" label="Choose a plan" />

// In a Field, required: the field's label names the group and its error describes it.
<Field invalid={!plan} required>
  <Field.Label>Plan</Field.Label>
  <PlanPicker plans={plans} value={plan} onValueChange={setPlan} label="Plan" />
  <Field.Error>Choose a plan to continue.</Field.Error>
</Field>
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `PlanPicker`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `plans` | `readonly Plan[]` | **required** | The plans, one radio card each: the name is the radio's label, the note and the price describe it. |
| `value` | `string` | — | The chosen plan's id, controlled. Omit it and the picker keeps its own, starting from `defaultValue`. |
| `defaultValue` | `string` | `none chosen` | The plan an uncontrolled picker starts on. |
| `onValueChange` | `(id: string) => void` | — | Called with the plan's id when the reader picks one. |
| `label` | `string` | **required** | The group's accessible name. |
| `name` | `string` | `generated` | The radios' name, which a form submits the chosen id under. |
| `form` | `string` | — | The id of the form the radios belong to, when the group sits outside it. |
| `orientation` | `'vertical' \| 'horizontal'` | — | A column of options, or a row that wraps (cards share it in equal columns). |
| `size` | `'sm' \| 'md'` | — | `md` is a 14px mark with 13px text; `sm` a 12px mark with 12px text. |
| `disabled` | `boolean` | — | Disables every radio. A disabled group is not submitted with its form. |
| `required` | `boolean` | — | Requires a choice: aria-required on the group, and `required` on the radios for the form's own validation. |
| `invalid` | `boolean` | — | Sets aria-invalid on the group and a danger border on its unchosen marks. Inside a Field, the field's `invalid` does this. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the radiogroup element. RadioGroup's form, disabled, required, invalid, size and orientation pass through. |

## Notes

A plan picker is a [radio group](https://tutn.io/lab/slant/docs/radio-group) of cards: each plan's name labels its radio, and its note and price describe it. The radios are native, so the arrow keys move between plans, Tab enters at the chosen one, and a form submits the chosen id without extra code. The chosen card fills with the accent and shows a check.

Since 0.5.0 the ref reaches the radiogroup `<div>`, not a fieldset, and the cards are `.sl-radio` labels with `data-checked`.

## Keyboard

| Keys | Does |
| --- | --- |
| ← / → / ↑ / ↓ | moves the selection between plans |
| Tab | reaches the continue button |

## Accessibility

- Each plan is a label wrapping its radio, named by the plan alone; the note and price are its description.

## Related

- [Field](Field.md): A form field: a label, a control, a description and an error, wired together.

## Lab recipes

- [Plan picker](https://tutn.io/lab/plan-picker): Three plans as a radio group, the chosen one highlighted, with a continue button. SwiftUI twin: `PlanPicker`.

## Styles

Classes: `sl-plan-period`, `sl-plan-price`.

Tokens its styles read: `--sl-font-mono`, `--sl-font-size-xs`, `--sl-muted`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
