import { useEffect, useRef, useState } from 'react'
import { Button, Row, Soundwave, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const variants = ['capsules', 'bars', 'line', 'dots', 'spokes', 'rings'] as const
// Samples kept: about two and a half seconds at the demo's 20 frames a second.
const history = 48
const step = 0.06

// A fake voice, in place of a microphone: three sines at syllable-like rates,
// gated by a slow phrase envelope that leaves pauses, plus a little noise.
function voice(time: number, noise: number) {
  const phrase = Math.max(0, 0.45 + 0.6 * Math.sin(time * 0.9))
  const syllables = 0.55 * Math.abs(Math.sin(time * 5.3)) + 0.3 * Math.abs(Math.sin(time * 8.9 + 1.3)) + 0.15 * Math.abs(Math.sin(time * 13.7 + 0.4))
  return Math.min(1, Math.max(0, phrase * syllables + noise * 0.08))
}

// The opening frame is drawn without noise, so the server and the browser draw the same picture.
const opening = 2
const still = Array.from({ length: history }, (_, index) => voice(opening + index * step, 0))

function Demo() {
  const [playing, setPlaying] = useState(false)
  const [levels, setLevels] = useState(still)
  const clock = useRef(opening + history * step)
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => {
      clock.current += step
      setLevels(previous => [...previous.slice(1), voice(clock.current, Math.random() - 0.5)])
    }, 50)
    return () => clearInterval(timer)
  }, [playing])
  return <Stack gap={14}>
    <Row justify="between">
      <Text muted>Six drawings of the same levels.</Text>
      <Button size="sm" aria-pressed={playing} onClick={() => setPlaying(value => !value)}>Simulate a voice</Button>
    </Row>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
      {variants.map(variant => <Stack key={variant} gap={12} style={{ alignItems: 'center', justifyContent: 'space-between', padding: '20px 12px 12px', border: '1px solid var(--sl-line)', borderRadius: 'var(--sl-radius)', background: 'var(--sl-surface)' }}>
        <div style={{ display: 'grid', placeItems: 'center', minHeight: 64, maxWidth: '100%' }}>
          <Soundwave levels={levels} variant={variant} />
        </div>
        <Text variant="mono" muted>{variant}</Text>
      </Stack>)}
    </div>
    <Text variant="hint">The demo's levels come from a few summed sines and a little noise; a real app measures them from its own audio (see the usage below). Each wave pauses off screen and holds still under reduced motion.</Text>
  </Stack>
}

// Soundwave: a voice level in six drawings, fed levels the caller measures.
const page: DocPage = {
  Demo,
  usage: `import { Soundwave } from '@tutn/slant'

// Levels run from 0 (silence) to 1, oldest first; they're resampled to \`count\` marks.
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
<Soundwave levels={levels} running={!muted} />`,
  components: ['Soundwave'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root.' },
  ],
  notes: <>
    <p>Soundwave draws loudness, nothing more: it records nothing and never asks for the microphone. Pass <code>levels</code> from your own audio graph, a recording's saved envelope or frequency bands. Each level is clamped to 0–1 (a value that isn't a number reads as 0), and the array is resampled to <code>count</code> marks, averaged when it is longer and interpolated when it is shorter. For <code>rings</code>, the levels split into one band per ring, the newest innermost, so a loud moment ripples outward as the history moves on. Quiet marks keep a minimum size, so silence still draws a row of slanted pixels.</p>
    <p>Without a <code>label</code> the wave is decorative and hidden from screen readers. With one it is a single image with that name, e.g. "Ada is speaking". It never announces the level; if the state matters, say it in text near the wave, such as a "Listening" status.</p>
    <p>Each new frame eases in over <code>--sl-duration-fast</code>. Off screen, in a hidden tab or with <code>running=&#123;false&#125;</code>, the wave keeps its last frame and ignores new levels, so you can keep feeding it without cost. Under <code>prefers-reduced-motion</code> it stops following each sample and draws a still, symmetric shape whose size follows the overall loudness (the mean of the levels, in tenths), with no transitions.</p>
    <p>The drawing is physical, like <a href="/lab/slant/docs/bar-chart">BarChart</a>'s: under <code>dir="rtl"</code> the oldest level stays on the left. For a single level with a value, use a <a href="/lab/slant/docs/meter">Meter</a>.</p>
  </>,
}

export default page
