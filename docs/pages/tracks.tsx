import { useEffect, useState } from 'react'
import { Button, FileTextIcon, MessageIcon, MonitorIcon, PauseIcon, PlayIcon, Row, Stack, Text, Tracks, UserIcon, type TracksTrack } from '@tutn/slant'
import type { DocPage } from '../types'

// A one-minute product walkthrough: the screen recording, the presenter's
// camera, the voice-over and the captions.
const duration = 60
const tracks: TracksTrack[] = [
  { id: 'screen', label: 'Screen', tone: 'accent', icon: <MonitorIcon size={14} />, clips: [
    { id: 'intro', start: 0, end: 7, label: 'Intro' },
    { id: 'tour', start: 7, end: 31, label: 'Dashboard tour' },
    { id: 'settings', start: 31, end: 50, label: 'Settings' },
    { id: 'outro', start: 50, end: 60, label: 'Outro' },
  ] },
  { id: 'camera', label: 'Camera', tone: 'success', icon: <UserIcon size={14} />, clips: [
    { id: 'hello', start: 0, end: 9, label: 'Hello' },
    { id: 'wrap', start: 47, end: 60, label: 'Wrap-up' },
  ] },
  { id: 'voice', label: 'Voice', tone: 'warning', icon: <MessageIcon size={14} />, clips: [
    { id: 'vo-3', start: 2, end: 22, label: 'VO take 3' },
    { id: 'vo-5', start: 24, end: 45, label: 'VO take 5' },
    { id: 'vo-6', start: 49, end: 58, label: 'VO take 6', disabled: true },
  ] },
  { id: 'captions', label: 'Captions', icon: <FileTextIcon size={14} />, clips: [
    { id: 'cap-1', start: 2, end: 8, label: 'Welcome' },
    { id: 'cap-2', start: 9, end: 21, label: 'Your dashboard' },
    { id: 'cap-3', start: 24, end: 36, label: 'Every agent, live' },
    { id: 'cap-4', start: 37, end: 45, label: 'Settings' },
  ] },
]
const names = new Map(tracks.flatMap(track => track.clips.map(clip => [clip.id, String(clip.label)] as const)))

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// A play button that runs the playhead to the end: smoothly, frame by frame,
// or under reduced motion in whole-second jumps.
function Demo() {
  const [time, setTime] = useState(12)
  const [playing, setPlaying] = useState(false)
  const [clip, setClip] = useState<string | null>('tour')

  useEffect(() => {
    if (!playing) return
    if (reducedMotion()) {
      const timer = window.setInterval(() => setTime(now => Math.min(duration, Math.floor(now) + 1)), 1000)
      return () => window.clearInterval(timer)
    }
    let frame = 0
    let last = performance.now()
    const advance = (now: number) => {
      const elapsed = (now - last) / 1000
      last = now
      setTime(previous => Math.min(duration, previous + elapsed))
      frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(frame)
  }, [playing])
  // Playback stops at the end.
  useEffect(() => { if (playing && time >= duration) setPlaying(false) }, [playing, time])

  const toggle = () => {
    if (!playing && time >= duration) setTime(0)
    setPlaying(!playing)
  }

  return <Stack gap={14}>
    <Row justify="between">
      <Button size="sm" variant="secondary" onClick={toggle}>
        {playing ? <PauseIcon size={14} /> : <PlayIcon size={14} />}{playing ? 'Pause' : 'Play'}
      </Button>
      <Text variant="mono" muted>{clip ? `Selected: ${names.get(clip)}` : 'No clip selected'}</Text>
    </Row>
    <Tracks tracks={tracks} duration={duration} value={time} onValueChange={setTime}
      selectedClip={clip} onSelectedClipChange={setClip} label="Walkthrough edit" />
    <Text variant="hint">Drag on the ruler to scrub. The playhead is a slider: arrows step a second, Shift or PageUp and PageDown six. Tab to the clips, walk them with the arrows, and select one with Enter or Space.</Text>
  </Stack>
}

// Tracks: tracks of clips under a ruler, with a playhead that scrubs.
const page: DocPage = {
  Demo,
  usage: `import { Tracks, type TracksTrack } from '@tutn/slant'

const tracks: TracksTrack[] = [
  { id: 'screen', label: 'Screen', tone: 'accent', icon: <MonitorIcon />, clips: [
    { id: 'intro', start: 0, end: 7, label: 'Intro' },
    { id: 'tour', start: 7, end: 31, label: 'Dashboard tour' },
  ] },
  { id: 'voice', label: 'Voice', tone: 'warning', clips: [
    { id: 'vo-3', start: 2, end: 22, label: 'VO take 3' },
  ] },
]

// Uncontrolled: the playhead starts at defaultValue (0), nothing selected.
<Tracks tracks={tracks} duration={60} defaultSelectedClip="tour" />

// Controlled: you hold the time (to play it) and the selection.
const [time, setTime] = useState(0)
const [clip, setClip] = useState<string | null>(null)
<Tracks tracks={tracks} duration={60} value={time} onValueChange={setTime}
  selectedClip={clip} onSelectedClipChange={setClip} label="Walkthrough edit" />

// Frames instead of seconds: format writes every time the timeline shows or reads.
<Tracks tracks={shots} duration={240} ticks={24} step={1} largeStep={24}
  format={frame => \`\${Math.floor(frame / 24)}s \${frame % 24}f\`} />`,
  components: ['Tracks'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLDivElement>', description: 'className, style, other attributes and the ref go on the root, the group named by label.' },
  ],
  notes: <>
    <p>A track is <code>{'{ id, label, clips, tone?, icon? }'}</code> and a clip <code>{'{ id, start, end, label, text?, tone?, disabled? }'}</code>, in seconds unless your <code>format</code> reads another unit. Each clip sits at <code>start / duration</code> and spans <code>(end − start) / duration</code> of its lane, as percentages on logical properties, so the server's HTML is already laid out and the whole timeline mirrors under right-to-left text. A clip takes its own tone, else its track's.</p>
    <h3>Keyboard</h3>
    <p>The playhead is a slider on the ruler. Right and Up step it on by <code>step</code>, Left and Down step it back (Left and Right swap under RTL), Shift with an arrow and PageUp or PageDown move by <code>largeStep</code>, Home and End jump to the ends, and it never leaves 0 to <code>duration</code>. The clips share one tab stop: the selected clip, else the first enabled one. The arrows walk them in order, track by track and by start time, Home and End jump to the first and last, and Enter, Space or a click selects one; selecting it again keeps it.</p>
    <h3>Pointer</h3>
    <p>Pressing anywhere on the ruler moves the playhead there, focuses it, and scrubs while you drag (the pointer is captured, so the drag can leave the ruler).</p>
    <h3>Screen readers</h3>
    <p>The timeline is a group named by <code>label</code>, and each track a group named by its label. The playhead reads its time as “0:12 of 1:00” (<code>messages.timeOf</code>), and each clip its name and span, “Intro, 0:00 to 0:07” (<code>messages.clipSpan</code>), with <code>aria-pressed</code> on the selected one. The ruler's marks, the readout and the playhead's line are hidden, since the slider already says where it is.</p>
    <h3>Reduced motion</h3>
    <p>Nothing in Tracks animates its position: the playhead and its line are placed where the value says, so a playing timeline moves as fast as you update <code>value</code>. The demo plays frame by frame, and under reduced motion in whole-second jumps.</p>
  </>,
}

export default page
