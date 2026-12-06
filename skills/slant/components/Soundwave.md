# Soundwave

A voice-level visualisation in six drawings, fed the levels you measure. New levels ease in over a short transition while the wave runs; off screen, in a hidden tab or with running={false} it keeps its last frame and ignores new levels, and under reduced motion it draws a still, symmetric frame sized by the overall loudness. The drawing is physical, like BarChart's: SVG never mirrors, so under dir="rtl" the oldest level still sits on the left.

```tsx
import { Soundwave } from '@tutn/slant'
```

- Group: media. Since 0.8.0, stable.
- Docs: [Soundwave](https://tutn.io/lab/slant/docs/soundwave)
- Source: [react/src/media/Soundwave.tsx](https://github.com/nirtuttnauer/slant/blob/main/react/src/media/Soundwave.tsx)

## Usage

```tsx
import { Soundwave } from '@tutn/slant'

// Levels run from 0 (silence) to 1, oldest first; they're resampled to `count` marks.
<Soundwave levels={levels} label="Microphone level" />
<Soundwave levels={levels} variant="capsules" count={5} size="sm" />
<Soundwave levels={levels} variant="rings" tone="success" size="lg" label="Ada is speaking" />

// The levels are yours: Slant never opens the microphone. One way to measure
// them, from an AnalyserNode your app owns (illustration only):
//   const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
//   const context = new AudioContext()
//   const analyser = context.createAnalyser()
//   context.createMediaStreamSource(stream).connect(analyser)
function useLevels(analyser: AnalyserNode | null, length = 48) {
  const [levels, setLevels] = useState<number[]>(() => Array(length).fill(0))
  useEffect(() => {
    if (!analyser) return
    const samples = new Uint8Array(analyser.fftSize)
    let frame = 0
    const read = () => {
      analyser.getByteTimeDomainData(samples)
      let sum = 0
      for (const sample of samples) sum += ((sample - 128) / 128) ** 2
      const loudness = Math.min(1, Math.sqrt(sum / samples.length) * 4)
      setLevels(previous => [...previous.slice(1), loudness])
      frame = requestAnimationFrame(read)
    }
    frame = requestAnimationFrame(read)
    return () => cancelAnimationFrame(frame)
  }, [analyser, length])
  return levels
}

const levels = useLevels(analyser)
<Soundwave levels={levels} variant="line" />

// Hold the drawing yourself, e.g. while muted: the last frame stays.
<Soundwave levels={levels} running={!muted} />
```

## Props

Generated from the TypeScript source. Inherited HTML attributes are left out: they pass through to the rendered element, with the ref.

### `Soundwave`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `levels` | `readonly number[]` | **required** | How loud it is, from 0 (silence) to 1 (the loudest), oldest first: a short history, or one value per frequency band. Values outside 0 to 1 are clamped and anything that isn't a number reads as 0. You supply them; Slant never opens the microphone. |
| `variant` | `Variant` | `'bars'` | The drawing. `capsules` are pills mirrored about the centre line, `bars` rise from the baseline, `line` is a smooth trace, `dots` are slanted pixels sized by the level, `spokes` radiate from a ring, and `rings` are concentric slanted outlines, the newest sound innermost. |
| `count` | `number` | `24, or 4 for rings` | How many marks to draw (rings, for `rings`). The levels are resampled to fit: averaged when there are more, interpolated when there are fewer. |
| `tone` | `Tone` | `'accent'` | The marks' colour. |
| `size` | `WaveSize` | `'md'` | The strip's height, 24, 40 or 64px, or for `spokes` and `rings` the side of the square, 40, 64 or 96px. The width follows from `count`, and the wave scales down to fit a narrower container. |
| `label` | `string` | — | Names the wave for screen readers (`role="img"`), e.g. "Ada is speaking". Omitted, the wave is decorative and `aria-hidden`. |
| `running` | `boolean` | `true` | False holds the last frame drawn and ignores new levels, as the wave does by itself off screen and in a hidden tab. |

### More props, from the docs page

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `…rest` | `HTMLAttributes<HTMLDivElement>` | — | className, style, other attributes and the ref go on the root. |

## Notes

Soundwave draws loudness, nothing more: it records nothing and never asks for the microphone. Pass `levels` from your own audio graph, a recording's saved envelope or frequency bands. Each level is clamped to 0–1 (a value that isn't a number reads as 0), and the array is resampled to `count` marks, averaged when it is longer and interpolated when it is shorter. For `rings`, the levels split into one band per ring, the newest innermost, so a loud moment ripples outward as the history moves on. Quiet marks keep a minimum size, so silence still draws a row of slanted pixels.

Without a `label` the wave is decorative and hidden from screen readers. With one it is a single image with that name, e.g. "Ada is speaking". It never announces the level; if the state matters, say it in text near the wave, such as a "Listening" status.

Each new frame eases in over `--sl-duration-fast`. Off screen, in a hidden tab or with `running={false}`, the wave keeps its last frame and ignores new levels, so you can keep feeding it without cost. Under `prefers-reduced-motion` it stops following each sample and draws a still, symmetric shape whose size follows the overall loudness (the mean of the levels, in tenths), with no transitions.

The drawing is physical, like [BarChart](https://tutn.io/lab/slant/docs/bar-chart)'s: under `dir="rtl"` the oldest level stays on the left. For a single level with a value, use a [Meter](https://tutn.io/lab/slant/docs/meter).

## Styles

Classes: `sl-soundwave`, `sl-soundwave-area`, `sl-soundwave-core`, `sl-soundwave-hub`, `sl-soundwave-line`, `sl-soundwave-mark`, `sl-soundwave-svg`.

Tokens its styles read: `--sl-accent`, `--sl-duration-fast`, `--sl-ease-out`, `--sl-tone`. See [theming.md](../theming.md#tokens).

---

[All components](../SKILL.md#components) · [Theming](../theming.md) · [Slant docs](https://tutn.io/lab/slant/docs)
