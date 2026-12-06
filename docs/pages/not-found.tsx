import { useState, type ReactNode } from 'react'
import { Button, NotFound, Row, Segmented, Stack } from '@tutn/slant'
import type { DocPage } from '../types'

const codes = [{ value: '404', label: '404' }, { value: '500', label: '500' }, { value: 'OOPS', label: 'OOPS' }] as const
type Code = typeof codes[number]['value']

const docs = '/lab/slant/docs/getting-started'
const pages: Record<Code, { title?: string; description: string; action?: ReactNode }> = {
  404: { description: 'The page may have moved, or the link may be old. With a mouse, move the pointer over the code.' },
  500: {
    title: 'Something broke on our side',
    description: 'It isn’t you. We’ve been told, and this page should be back shortly.',
    // Reloading this page is, quite literally, trying again.
    action: <>
      <Button asChild variant="primary"><a href="/lab/slant/docs/not-found">Try again</a></Button>
      <Button asChild variant="ghost"><a href={docs}>Back to the docs</a></Button>
    </>,
  },
  OOPS: { title: 'That didn’t go to plan', description: 'Any code draws: the digits and A to Z. Other characters leave a gap.' },
}

// One NotFound, switched between three codes, the last two with their own
// words and the 500 with its own actions.
function Demo() {
  const [code, setCode] = useState<Code>('404')
  const shown = pages[code]
  return <Stack gap={4}>
    <Row justify="center"><Segmented size="sm" options={codes} value={code} onValueChange={setCode} label="Code" /></Row>
    <NotFound code={code} headingLevel={2} title={shown.title} description={shown.description}
      href={docs} actionLabel="Back to the docs" action={shown.action} />
  </Stack>
}

// NotFound: an error code in slanted pixels, with a heading and a way out.
const page: DocPage = {
  Demo,
  usage: `import { Button, NotFound } from '@tutn/slant'

// The defaults: the code 404, "Page not found" (messages.notFound) and a
// link home (messages.goHome).
<NotFound />

// Your own words and destination. Inside a page that already has an h1,
// lower the heading.
<NotFound
  code="500"
  title="Something broke on our side"
  description="It isn’t you. We’ve been told, and this page should be back shortly."
  href="/status"
  actionLabel="See the status page"
  headingLevel={2}
/>

// A router's link, or several actions: replace the default one (null for none).
<NotFound action={<Button asChild variant="primary"><Link to="/">Go home</Link></Button>} />

// Hold the shimmer and the pointer's push. Off screen they stop on their own.
<NotFound running={false} />`,
  components: ['NotFound'],
  props: [
    { name: '…rest', type: 'HTMLAttributes<HTMLElement>', description: 'className, style, other attributes and the ref go on the section.' },
  ],
  notes: <>
    <h3>Accessibility</h3>
    <p>The root is a <code>section</code> named by its heading, so it is a region landmark. The heading reads the code first, from visually hidden text: screen readers hear “404: Page not found”. The pixel drawing itself is <code>aria-hidden</code>. Pick <code>headingLevel</code> to fit the page: 1 when the error is the page, 2 or 3 when it sits under a heading of yours. The default action is a real link, a primary <a href="/lab/slant/docs/button">Button</a> rendered with <code>asChild</code>.</p>

    <h3>The code</h3>
    <p>The code is set in Slant’s own pixel font, five by seven cells a character: the digits and A to Z, with lowercase drawn as capitals. Any other character leaves a gap. Every cell keeps a faint socket, and the lit ones are slanted pixels in the accent colour. The code always reads left to right, under <code>dir="rtl"</code> too. Its pixels shrink to fit the width the code is given, up to 14px; set <code>--sl-not-found-pixel-size</code> for another largest size.</p>

    <h3>Motion</h3>
    <p>With a mouse or trackpad, pixels near the pointer move out of its way, further the closer they are, and settle back into their sockets when it leaves. Every few seconds a soft band of light crosses the code. Both stop off screen, in a hidden tab and with <code>running=&#123;false&#125;</code>. Under reduced motion, and on a touch screen, the code stands still and whole. <a href="/lab/slant/docs/pixel-field">Pixel field</a> is the same idea as a whole surface.</p>
  </>,
}

export default page
