# AvatarEditor

The pixel buddy editor: a large preview with the name and Randomize, then colour (with a custom colour), expression, accent and accessory. Ported from Hearth's Mekomi avatar editor. The ref and other attributes go on the root.

```tsx
import { AvatarEditor } from '@tutn/slant'
```

- Group: people. Since 0.8.0, stable.
- Docs: [Avatar editor](https://tutn.io/lab/slant/docs/avatar-editor)
- Source: [react/src/people/AvatarEditor.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/people/AvatarEditor.tsx)

## Usage

```tsx
import { AvatarEditor, PixelBuddy, seededBuddy, type AvatarCustomization } from '@tutn/slant'

// Controlled: keep what the person picks, then draw it anywhere with PixelBuddy.
const [avatar, setAvatar] = useState<AvatarCustomization>(() => user.avatar ?? seededBuddy(user.id))
<AvatarEditor seed={user.id} name={user.name} value={avatar} onValueChange={setAvatar} />
<PixelBuddy seed={user.id} avatar={avatar} />

// Back to the seeded buddy.
setAvatar(seededBuddy(user.id))

// Uncontrolled: starts from the seeded buddy (or defaultValue) and keeps its own.
<AvatarEditor seed={session.id} name="Release notes" onValueChange={saveAvatar} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `AvatarEditor`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `seed` | `string` | **required** | The seed the buddy is drawn from (a user or session id): it sets the starting buddy and every preview's colours. |
| `name` | `ReactNode` | — | Shown under the preview: the person's or session's name. |
| `value` | `AvatarCustomization` | — | The customization, controlled. Leave it out to let the editor keep its own. |
| `defaultValue` | `AvatarCustomization` | `seededBuddy(seed)` | The customization an uncontrolled editor starts from. |
| `onValueChange` | `(value: AvatarCustomization) => void` | — | Called with the whole new customization on every change: a pick, a valid hex colour, the colour picker, Randomize. |
| `previewSize` | `number` | `156` | The preview's width and height, in pixels. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, the ref and other attributes go on the root, a group named messages.buddy. |

## Notes

### What it saves

The value is an `AvatarCustomization`: `version: 1`, a colour that is a palette id (`{ kind: 'palette', id: 'teal' }`) or a custom `#RRGGBB` fill (`{ kind: 'custom', fill: '#3366CC' }`), a face, an accent and an accessory. Palette colours are saved by id, so the palette can grow without breaking saved buddies. Store it as it comes and hand it to [PixelBuddy](https://tutn.io/lab/slant/docs/pixel-buddy)'s `avatar`. To go back to the seeded buddy, set `seededBuddy(seed)`.

### Keyboard

Colour, Expression, Accent and Accessory are four radio groups, each named by its visible heading. Tab moves between the groups and reaches only the checked option of each; the arrow keys move and select at once (Left and Right swap under right-to-left text), and Home and End jump to the first and last option. While a custom colour is chosen no swatch is checked, and Tab lands on the first.

### Custom colour

Under the swatches, the native colour picker and a hex field choose any colour. The hex field keeps what you type to itself until it is a full `#RRGGBB`, then commits it; an incomplete value is marked invalid when you leave the field, and Escape puts back the committed colour. A swatch, the picker or Randomize replaces whatever was typed. A custom fill takes whichever face ink reads better on it.

### Strings and motion

The headings, colour names, option names and Randomize come from the root's `messages` (`buddyColor`, `buddyColors`, `buddyFaces`, `buddyRandomize` and the rest). The preview hops when a pick or Randomize changes it, and every option's buddy hops under the pointer; off screen, and under reduced motion, nothing moves.

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | moves between the four groups, the colour fields, and the buttons |
| ← / → / ↑ / ↓ | move through a group and pick as they go |
| Home / End | pick the first or last choice |
| Enter / Space | activates Randomize, Reset, or Save |

## Accessibility

- Each group is a `radiogroup` named by its heading; a custom colour leaves no swatch checked.
- Save and Reset report through a `status` line; the buddies are decorative beside the visible names.

## Related

- [PixelBuddy](PixelBuddy.md): A pixel buddy: the slanted pixel as a small character, one per seed, in an identity colour with a face, an accent and an accessory.

## Lab recipes

- [Buddy editor](https://tutn.io/lab/buddy-editor): A profile card for picking your pixel buddy: colour, expression, accent and accessory, a custom colour, Randomize, and Save or Reset. SwiftUI twin: `BuddyEditor`.

## Styles

Classes: `sl-avatar-editor`, `sl-avatar-editor-choice`, `sl-avatar-editor-choice-label`, `sl-avatar-editor-choices`, `sl-avatar-editor-color`, `sl-avatar-editor-controls`, `sl-avatar-editor-custom`, `sl-avatar-editor-custom-label`, `sl-avatar-editor-group`, `sl-avatar-editor-hex`, `sl-avatar-editor-name`, `sl-avatar-editor-preview`, `sl-avatar-editor-stage`, `sl-buddy-motion`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-bg`, `--sl-buddy-phase`, `--sl-control-sm`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-duration-slower`, `--sl-ease-in-out`, `--sl-ease-out`, `--sl-font-size-lg`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-line`, `--sl-line-strong`, `--sl-muted`, `--sl-radius`, `--sl-radius-small`, `--sl-slant`, `--sl-space-2xs`, `--sl-space-lg`, `--sl-space-md`, `--sl-space-sm`, `--sl-space-xl`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
