# Avatar

An avatar: a photo over its initials, with an optional presence pixel in the corner. Without a name, the dashed placeholder for nobody.

```tsx
import { Avatar } from '@tutn/slant'
```

- Group: people. Since 0.1.0, stable.
- Docs: [Avatar](https://tutn.io/lab/slant/docs/avatar)
- Source: [react/src/people/Avatar.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/people/Avatar.tsx)

## Usage

```tsx
import { Avatar } from '@tutn/slant'

// name is the tooltip and what screen readers hear; status adds the presence pixel.
<Avatar initials="AK" name="Ada K." status="online" />
<Avatar initials="JR" name="Juno R." status="away" tone="accent" />

// Without initials, they come from the name: "Tal Shapiro" gives "TS".
<Avatar name="Tal Shapiro" />

// A photo covers the initials once it loads. If it fails, the initials stay.
<Avatar name="Ada K." src="/people/ada.jpg" status="online" />

// size is the diameter in pixels, 34 by default.
<Avatar initials="TS" name="Tal S." size={44} />

// tone="tint": one of five tints, picked from the name, the same everywhere.
// tint picks one yourself (and implies the tone).
<Avatar name="Ada Lovelace" tone="tint" />
<Avatar name="Ada Lovelace" tint={4} />

// No name: the dashed "Unassigned" placeholder.
<Avatar />
<Avatar name={task.assignee?.name} tone="tint" />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Avatar`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `initials` | `string` | `` the first letters of the first two words of `name`, uppercased `` | One or two letters shown in the circle. |
| `name` | `string` | — | The person's name: the tooltip, and read by screen readers with the status (`messages.presence`). Without one (or with an empty one) the avatar is the unassigned placeholder: a dashed circle with a person glyph, named `messages.unassigned`. |
| `src` | `string` | — | A photo URL. It covers the initials once it loads; if it fails to load, the initials stay. |
| `status` | `AvatarStatus` | — | Adds a presence pixel in the matching colour. |
| `size` | `number` | `34` | The diameter in pixels. |
| `tone` | `'neutral' \| 'accent' \| 'tint'` | `` 'tint' when `tint` is given, else 'neutral' `` | A surface, an accent-tinted background, or `tint`: one of five tints picked by the name, the same for that name everywhere (rendered as `data-tint`). |
| `tint` | `1 \| 2 \| 3 \| 4 \| 5` | — | Picks the tint (1 to 5) instead of the name's own, for `tone="tint"`. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes` | — | className, style, the ref and other attributes reach the root <span>. |

## Notes

### Tints

`tone="tint"` gives each name one of five tints, rendered as `data-tint="1"` to `"5"`: a soft mix of `--sl-chart-1` to `--sl-chart-5` with the surface. The tint is picked by a fixed hash of the name (FNV-1a over the code points of the trimmed name, mod 5), so “Ada Lovelace” has the same tint in every list, on every page and after a reload, and server and client agree. Pass `tint` to pick one instead, for a person whose colour is set elsewhere; on its own it implies `tone="tint"`, and another tone wins over it.

### Unassigned

`name` is optional. Without one, or with only spaces, the avatar is the placeholder for nobody: a dashed hairline circle with no fill and a muted person glyph, marked `data-unassigned`, for the assignee of a task no one has picked up. `initials` and the tint don't apply; `status` still does.

## Styles

Classes: `sl-avatar`, `sl-avatar-glyph`, `sl-avatar-image`, `sl-avatar-initials`, `sl-avatar-status`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-avatar-size`, `--sl-avatar-tint`, `--sl-chart-1`, `--sl-chart-2`, `--sl-chart-3`, `--sl-chart-4`, `--sl-chart-5`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-xs`, `--sl-muted`, `--sl-pop-transform`, `--sl-slant`, `--sl-success`, `--sl-surface`, `--sl-surface-2`, `--sl-text`, `--sl-warning`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
