# RelativeTime

A time read relative to now ("12 seconds ago", "in 3 days") in a <time> carrying the ISO date, kept current by the page's shared clock (useNow): it re-renders every second while the time is under a minute away, then every minute, then every hour, and not at all while the page is hidden. On the server and during hydration, where there is no clock yet, it shows the absolute date instead. The full date shows in a Tooltip on hover and keyboard focus. The ref, className, style and other attributes go on the <time>; the tooltip is its own element.

```tsx
import { RelativeTime } from '@tutn/slant'
```

- Group: data. Since 0.15.0, stable.
- Docs: [Relative time](https://tutn.io/lab/slant/docs/relative-time)
- Source: [react/src/data/RelativeTime.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/data/RelativeTime.tsx)

## Usage

```tsx
import { RelativeTime, Text } from '@tutn/slant'

// A Date, a timestamp or an ISO string: "12 seconds ago", "in 3 days".
<Text variant="hint">Updated <RelativeTime date={run.updatedAt} /></Text>

// Stale once it is older than 10 minutes: the warning colour, and data-stale.
<RelativeTime date={captured} staleAfter={10 * 60_000} />

// Intl's own options, and a language: "1 day ago" rather than "yesterday", in Hebrew.
<RelativeTime date={due} format={{ numeric: 'always' }} locale="he" />

// No tooltip, so no tab stop either; in tests, your own clock.
<RelativeTime date={sentAt} tooltip={false} now={() => time} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `RelativeTime`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `date` | `Date \| number \| string` | **required** | The moment: a Date, a timestamp in milliseconds, or a string `new Date()` reads, such as an ISO date. An invalid date shows a dash. |
| `locale` | `string` | `the document's lang, else 'en'` | The language the time is written in, e.g. `he`. When given, it also sets the element's `lang`, so a screen reader reads the words in that language. Pass one when the page is rendered on a server. |
| `format` | `Intl.RelativeTimeFormatOptions` | `{ numeric: 'auto', style: 'long' }` | How `Intl.RelativeTimeFormat` writes the time, laid over the default: `numeric: 'always'` says "1 day ago" where the default says "yesterday", and `style: 'short'` says "12 sec. ago". |
| `staleAfter` | `number` | — | Milliseconds after which the time reads as stale: once it is older than this, the text turns the warning colour and the element gets `data-stale`. |
| `tooltip` | `boolean` | `true` | Shows the full date and time in a Tooltip on hover and keyboard focus, and makes the time focusable so keyboard users can reach it. |
| `now` | `() => number` | — | The clock, in milliseconds since the epoch. Pass your own to drive it in tests or to sync with a server's time. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLTimeElement>` | — | The ref, className, style and other attributes go on the <time>. The tooltip is a separate element in a portal. |

## Notes

### Words

The text comes from `Intl.RelativeTimeFormat`, in the largest unit that fits, rounded to the nearest whole one: seconds under a minute, then minutes, hours, days, weeks, months and years. A count that rounds up to the next unit reads as one of it, so 59.6 seconds is "1 minute ago", never "60 seconds ago". The default `numeric: 'auto'` says "now", "yesterday" and "next month"; `format` is laid over it, so `{ style: 'short' }` keeps those words and `{ numeric: 'always' }` says "1 day ago". The language is `locale`, else the document's `lang`, else English.

### Ticking

Every RelativeTime on the page shares one clock per step, so a hundred of them tick in the same frame on one timer. A time under a minute away renders every second, one under an hour every minute, and anything further every hour; the steps fall on the clock's whole seconds, minutes and hours, and they stop while the page is hidden and catch up when it shows. Near `staleAfter` it ticks every second, so it turns stale on time. `now` swaps the clock it reads, to drive it in tests or to follow a server's time.

### Stale

Once the time is older than `staleAfter` milliseconds, the text turns the warning colour and the element gets `data-stale`, which your own styles can use too. A time in the future is never stale.

### Server rendering

There is no clock on the server or during hydration, so a RelativeTime writes the absolute date then ("Oct 31, 2026, 9:30 AM") and switches to relative words once the page hydrates. The server writes that date in its own time zone and the browser in the reader's; the time allows for the difference, so hydration doesn't warn. Pass `locale` when you render on a server, so both write the same language.

### Invalid dates

A date that `new Date()` can't read shows a dash, with no `dateTime`, no tooltip and no tab stop.

## Related

- [Text](Text.md): The kit's text styles.

## Styles

Classes: `sl-relative-time`.

Tokens its styles read: `--sl-radius-small`, `--sl-text`, `--sl-warning`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
