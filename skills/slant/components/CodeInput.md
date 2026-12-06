# CodeInput

One box per digit of a verification code: typing advances, Backspace steps back from an empty box, and pasting fills every box.

```tsx
import { CodeInput } from '@tutn/slant'
```

- Group: controls. Since 0.1.0, stable.
- Docs: [Code input](https://tutn.io/lab/slant/docs/code-input)
- Source: [react/src/controls/CodeInput.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/controls/CodeInput.tsx)

## Usage

```tsx
import { CodeInput } from '@tutn/slant'

// Uncontrolled: it keeps its own code, and a name submits it with the form.
<form action="/verify">
  <CodeInput name="code" onComplete={code => verify(code)} />
</form>

// Controlled: the code is a string, a space for each empty box inside it.
const [code, setCode] = useState('')
<CodeInput value={code} onValueChange={setCode} invalid={rejected} />

// A shorter code with its own labels.
<CodeInput length={4} label="PIN" digitLabel={index => `PIN digit ${index + 1}`} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `CodeInput`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `length` | `number` | `6` | Number of boxes. |
| `value` | `string` | — | The code, one character per box: a space for an empty box inside the code, and trailing empty boxes left off ('12 4' fills boxes 1, 2 and 4). Pass it to control the input; leave it out and use `defaultValue` to let it keep its own. |
| `defaultValue` | `string` | `''` | The starting code when uncontrolled, in the same form as `value`. |
| `onValueChange` | `(value: string) => void` | — | Called with the new code on every edit or paste, in the same form as `value`. |
| `onComplete` | `(code: string) => void` | — | Called with the joined code once every box holds a digit. |
| `name` | `string` | — | Renders a hidden input with this name carrying the code, for a native form. |
| `form` | `string` | — | The id of the form the hidden input belongs to, when it sits outside that form. |
| `invalid` | `boolean` | — | Marks every box as invalid (aria-invalid), e.g. after a rejected code. Inside a Field, the field's `invalid` does this. |
| `disabled` | `boolean` | — | Disables every box; a disabled code is not submitted with its form. |
| `label` | `string` | `` 'Verification code' (the root's `messages.verificationCode`) `` | The group's accessible name. |
| `digitLabel` | `(index: number) => string` | `` index => `Digit ${index + 1}` (the root's `messages.digit`) `` | The accessible name of each box, from its zero-based index. |
| `autoFocus` | `boolean` | — | Focuses the first empty box on mount. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style and other attributes go on the group element, which also takes the ref. |

## Notes

The value is a string with one character per box: a space stands for an empty box inside the code, and trailing empty boxes are left off, so `'12 4'` fills the first, second and fourth boxes. `onComplete` fires with the joined digits once every box holds one.

The first box asks for `one-time-code` autocompletion, so phones can fill it from a text message. The labels default to the root’s `messages.verificationCode` and `messages.digit`.

## Keyboard

| Keys | Does |
| --- | --- |
| Digits | fill a box and move to the next |
| Backspace | clears the box and moves back |
| Paste | spreads a pasted code across the boxes |

## Accessibility

- A live region announces completion and errors.

## Lab recipes

- [Verification code](https://tutn.io/lab/verification-code): Six single-digit inputs that behave as one field: typing advances, Backspace steps back, paste fills them all. SwiftUI twin: `VerificationCodeField`.

## Styles

Classes: `sl-code`, `sl-code-digit`.

Tokens its styles read: `--sl-bg`, `--sl-code-length`, `--sl-control-lg`, `--sl-disabled-opacity`, `--sl-font-mono`, `--sl-font-size-xl`, `--sl-line`, `--sl-radius`, `--sl-space-md`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
