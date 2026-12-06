import { Loader, type LoaderProps, type LoaderVariant } from '@tutn/slant'
import type { ComponentType } from 'react'
import type { FigureSpec } from '../../types'

// What the site says about each <Loader variant>: its name, a one-word name
// for tight switchers, a summary, and the mono caption under a Fig card. Kept
// apart from ./index.ts so the home page can show a few loaders without the
// Lab's sources.
export const loaderCopy: Record<LoaderVariant, { title: string; short: string; summary: string; caption: string }> = {
  'pixel-cube': { title: 'Pixel cube', short: 'Cube', caption: 'CSS 3D · 54 pixels · 9s turn',
    summary: 'Six faces of rounded pixels fold into a cube that turns while its pixels pulse in sequence.' },
  'wave-grid': { title: 'Wave grid', short: 'Wave', caption: 'CSS 3D · 49 pixels · 2.4s wave',
    summary: 'A field of pixels on an isometric plane rises and falls on a wave that travels out from the centre.' },
  'pixel-orbit': { title: 'Pixel orbit', short: 'Orbit', caption: 'CSS 3D · 3 rings · 19 pixels',
    summary: 'Slanted pixels circle a centre pixel on three rings set 60° apart, each at its own speed.' },
  helix: { title: 'Helix', short: 'Helix', caption: 'CSS 3D · 36 pixels · 6s turn',
    summary: 'Two strands of pixels twist around a column of faint rungs as it turns.' },
  'stack-flip': { title: 'Stack flip', short: 'Flip', caption: 'CSS 3D · 4 pixels · 2.8s cycle',
    summary: 'Four slanted pixels stacked in depth: the front one flips over to the back as the rest step forward.' },
  'pixel-ring': { title: 'Pixel ring', short: 'Ring', caption: 'CSS 3D · 12 pixels · 1.2s sweep',
    summary: 'A bright head sweeps around a tilted ring of slanted pixels, lifting each one as it passes.' },
  'stack-drop': { title: 'Stack drop', short: 'Drop', caption: 'CSS 3D · 4 pixels · 3.2s cycle',
    summary: 'Pixels drop one by one into a shallow well; when the row is full it flashes and clears.' },
  'scan-grid': { title: 'Scan grid', short: 'Scan', caption: 'CSS 3D · 64 pixels · 2.6s scan',
    summary: 'A bar sweeps across a tilted grid, and each row lifts and lights as it passes.' },
  'squash-bounce': { title: 'Squash bounce', short: 'Bounce', caption: 'CSS 3D · 1 pixel · 1.1s bounce',
    summary: 'One slanted pixel bounces on a tilted floor with squash and stretch, its shadow widening as it lands.' },
}

// One component per variant, so a Fig card can draw it like any figure.
const components: Record<LoaderVariant, ComponentType<LoaderProps>> = {
  'pixel-cube': props => <Loader {...props} variant="pixel-cube" />,
  'wave-grid': props => <Loader {...props} variant="wave-grid" />,
  'pixel-orbit': props => <Loader {...props} variant="pixel-orbit" />,
  helix: props => <Loader {...props} variant="helix" />,
  'stack-flip': props => <Loader {...props} variant="stack-flip" />,
  'pixel-ring': props => <Loader {...props} variant="pixel-ring" />,
  'stack-drop': props => <Loader {...props} variant="stack-drop" />,
  'scan-grid': props => <Loader {...props} variant="scan-grid" />,
  'squash-bounce': props => <Loader {...props} variant="squash-bounce" />,
}

// A variant as a Fig card's figure (slug = variant), without source.
export const loaderFigure = (variant: LoaderVariant): FigureSpec => {
  const { title, summary, caption } = loaderCopy[variant]
  return { slug: variant, title, summary, caption, Component: components[variant] }
}
