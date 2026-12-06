# AvatarStack

Overlapping avatars; every third one takes the accent tone. Past `max`, the rest collapse into a "+N" bubble, which (expandable) opens the full list as an inline disclosure: the stack's next sibling, so the ref, className and other attributes stay on the stack's <ul>.

```tsx
import { AvatarStack } from '@tutn/slant'
```

- Group: people. Since 0.1.0, stable.
- Docs: [Avatar stack](https://tutn.io/lab/slant/docs/avatar-stack)
- Source: [react/src/people/Avatar.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/people/Avatar.tsx)

## Usage

```tsx
import { AvatarStack, type AvatarPerson } from '@tutn/slant'

const people: AvatarPerson[] = [
  { id: 'ak', initials: 'AK', name: 'Ada K.', status: 'online' },
  { id: 'jr', initials: 'JR', name: 'Juno R.', status: 'away' },
  { id: 'ts', initials: 'TS', name: 'Tal S.' },
]

// Past max, the rest collapse into one "+N" bubble, a button that opens a
// list of everyone under the stack. It keeps its own open state.
<AvatarStack people={people} label="People on this project" max={4} />

// Control it with open and onOpenChange, or keep a static bubble.
<AvatarStack people={reviewers} label="Reviewers" max={3} open={open} onOpenChange={setOpen} />
<AvatarStack people={watchers} label="Watchers" max={3} expandable={false} />

// overflow draws the bubble's text; screen readers still hear "17 more".
<AvatarStack people={watchers} label="Watchers" max={3}
  overflow={hidden => hidden > 9 ? '9+' : `+${hidden}`} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `AvatarStack`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `people` | `AvatarPerson[]` | **required** | The people, in order: `{ id, name, initials?, src?, status? }`. Every third one takes the accent tone. |
| `label` | `string` | **required** | The list's accessible name. |
| `max` | `number` | — | How many avatars to show before the rest collapse into a "+N" bubble. All of them when omitted. |
| `overflow` | `(hidden: number) => ReactNode` | `` hidden => `+${hidden}` `` | Replaces the bubble's visible "+N". Screen readers hear `messages.more(hidden)` either way. |
| `expandable` | `boolean` | `true` | Makes the "+N" bubble a button that opens a list of everyone (avatar, name and status) right after the stack. False keeps a static bubble. |
| `open` | `boolean` | — | Whether the full list is open. Pass it to control the stack; leave it out and it keeps its own state. |
| `defaultOpen` | `boolean` | `false` | Whether the full list starts open when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` | — | Called with the requested state when the bubble is pressed. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes` | — | className, style, the ref and other attributes reach the root <ul>. |

## Keyboard

| Keys | Does |
| --- | --- |
| Tab | reaches the join button |
| Enter / Space | joins or leaves |

## Accessibility

- Joining announces through a live region; avatars are hidden from assistive technology in favour of the label.

## Lab recipes

- [Presence](https://tutn.io/lab/presence): Overlapping avatars for who is here, with a join button and an overflow count. SwiftUI twin: `PresenceStack`.

## Styles

Classes: `sl-avatar`, `sl-avatar-initials`, `sl-avatars`, `sl-avatars-item`, `sl-avatars-more`, `sl-avatars-panel`, `sl-avatars-panel-item`, `sl-avatars-panel-name`, `sl-avatars-panel-status`.

Tokens its styles read: `--sl-accent`, `--sl-accent-soft`, `--sl-avatar-size`, `--sl-avatar-tint`, `--sl-chart-1`, `--sl-chart-2`, `--sl-chart-3`, `--sl-chart-4`, `--sl-chart-5`, `--sl-duration-base`, `--sl-duration-slow`, `--sl-ease-out`, `--sl-font-mono`, `--sl-font-size-md`, `--sl-font-size-sm`, `--sl-font-size-xs`, `--sl-muted`, `--sl-pop-transform`, `--sl-space-sm`, `--sl-space-xs`, `--sl-surface`, `--sl-surface-2`, `--sl-text`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
