import { useState } from 'react'
import { Badge, Card, Carousel, Stack, Text } from '@tutn/slant'
import type { DocPage } from '../types'

const highlights = [
  { title: 'Checkpoints', tone: 'accent', body: 'Save a branch before a risky change, and step back to it in one move.' },
  { title: 'Review', tone: 'success', body: 'Hand a change to a reviewer with its diff, notes and checks attached.' },
  { title: 'Handoff', tone: 'warning', body: 'Pass a task on with everything the next person needs to pick it up.' },
  { title: 'Presence', tone: 'neutral', body: 'See who is in the workspace and what each of them has open.' },
] as const

// A release's highlights, one per slide. Autoplay waits for the reader: it
// starts stopped, and the play button starts it.
function Demo() {
  const [slide, setSlide] = useState(0)
  return <Stack gap={14}>
    <Carousel label="Release highlights" value={slide} onValueChange={setSlide} autoplay={4000} defaultPlaying={false}>
      {highlights.map(item => <Carousel.Slide key={item.title}>
        <Card title={item.title} header={<Badge tone={item.tone} pixel>New</Badge>} style={{ height: '100%' }}>
          <Text>{item.body}</Text>
        </Card>
      </Carousel.Slide>)}
    </Carousel>
    <Text variant="hint">Play to rotate every four seconds (it pauses under the pointer or with focus inside), or previous and next, the indicators, Left and Right on the focused track, or a swipe. Showing {highlights[slide].title}.</Text>
  </Stack>
}

// Carousel: slides that snap into place, with previous, next and indicators.
const page: DocPage = {
  Demo,
  usage: `import { Carousel } from '@tutn/slant'

// Uncontrolled: starts at defaultValue (0 when omitted), the first slide in view.
<Carousel label="Release highlights">
  <Carousel.Slide><Highlight id="checkpoints" /></Carousel.Slide>
  <Carousel.Slide><Highlight id="review" /></Carousel.Slide>
  <Carousel.Slide><Highlight id="handoff" /></Carousel.Slide>
</Carousel>

// Controlled, two at a time, wrapping at the ends, without indicators.
<Carousel label="Screenshots" value={index} onValueChange={setIndex} perView={2} loop indicators={false}>
  {shots.map(shot => <Carousel.Slide key={shot.id} aria-label={shot.caption}><img src={shot.src} alt="" /></Carousel.Slide>)}
</Carousel>

// Autoplay: on to the next slide every 5 seconds (or every n ms), wrapping at
// the end, with a play/pause button. Uncontrolled it starts playing, unless
// defaultPlaying={false} or the reader prefers reduced motion.
<Carousel label="Customer stories" autoplay>{stories}</Carousel>
<Carousel label="Customer stories" autoplay={8000} playing={playing} onPlayingChange={setPlaying}>{stories}</Carousel>`,
  components: ['Carousel'],
  props: [
    { name: 'Carousel.Slide …rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on the slide\'s div. Each slide is a group named "2 of 5" (messages.slideOf) unless you give it aria-label or aria-labelledby.' },
    { name: '…rest', type: 'HTMLAttributes', description: 'className, style, other attributes and the ref go on the root <section>. The root sets --sl-carousel-per-view in its style; set --sl-carousel-gap to change the space between slides.' },
  ],
  keyboard: [
    { keys: 'Tab', does: 'moves through the play/pause button (with autoplay; always first), the track, the slides in view, the indicators, previous and next' },
    { keys: 'Left / Right', does: 'on the focused track or a focused slide, the previous or next slide (swapped under RTL)' },
    { keys: 'Enter / Space', does: 'presses the focused button: play/pause, an indicator, previous or next' },
  ],
  a11y: [
    'The root is a `<section>` with `aria-roledescription="carousel"`, named by `label`; each slide is a group with `aria-roledescription="slide"`, named “2 of 5” (`messages.slideOf`) unless you name it.',
    'Slides out of view are `inert`, and the track is a polite live region, so a slide that comes into view is announced.',
    'With autoplay, a play/pause button comes first in the tab order, named by what a press does: `messages.stopRotation` (“Stop automatic slide show”) while playing, `messages.startRotation` while stopped. The track’s live region is `off` while the carousel rotates by itself, so moves it makes alone aren’t read out.',
    'Autoplay pauses while the pointer is over the carousel, while focus is anywhere inside it (except on the play/pause button), and while the page is hidden or the carousel off screen. Under `prefers-reduced-motion` an uncontrolled carousel starts stopped.',
  ],
  notes: <>
    <p>The APG carousel: a <code>&lt;section&gt;</code> with <code>aria-roledescription="carousel"</code> and a label, whose slides are groups with <code>aria-roledescription="slide"</code>. The value is the first slide fully in view. Previous and next are disabled at the ends unless <code>loop</code>; a focused one that disables itself hands focus to the other. The indicators, one per position, mark the current one with <code>aria-current</code>.</p>
    <p>The track is a scroll-snap container, so touch and trackpads scroll it too, and the value follows that scrolling. With focus on the track (or on a slide that takes focus), Left and Right move to the previous and next slide, swapped under right-to-left text. Moving scrolls only the track, smoothly unless the reader prefers reduced motion.</p>
    <p>Slides out of view are <code>inert</code>, so Tab, a screen reader's virtual cursor and the track's polite live region only meet the slides on screen; one coming into view is announced.</p>
    <h3>Autoplay</h3>
    <p><code>autoplay</code> moves on to the next position every 5000 ms, or every <code>autoplay</code> ms when it's a number, wrapping from the last to the first as with <code>loop</code>; each move calls <code>onValueChange</code>. Every move, the reader's or its own, starts the wait over, so a slide the reader brings up gets the whole interval. It pauses, without changing <code>playing</code>, while the pointer is over the carousel, while focus is inside it, and while the page is hidden or the carousel scrolled off screen, and goes on (from a fresh interval) when that ends. The play/pause button itself is left out of the pointer and focus pauses, so pressing play starts it at once.</p>
    <p>The play/pause button is a ghost icon button, first in the DOM so it's the first control Tab reaches, and drawn at the start of the controls row. <code>playing</code>, <code>defaultPlaying</code> and <code>onPlayingChange</code> hold its state. Under <code>prefers-reduced-motion</code> an uncontrolled carousel starts stopped (without calling <code>onPlayingChange</code>), until the reader presses play; a controlled <code>playing</code> is followed as given. No timer runs before mount or after unmount, and the first render (on the server and in hydration) never rotates.</p>
  </>,
}

export default page
