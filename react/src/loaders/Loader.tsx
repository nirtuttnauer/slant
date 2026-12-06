import { forwardRef, type ComponentType, type HTMLAttributes } from 'react'
import { cx } from '../cx'
import { a11yLabel } from '../internal'
import { HelixFigure } from './figures/Helix'
import { PixelCubeFigure } from './figures/PixelCube'
import { PixelOrbitFigure } from './figures/PixelOrbit'
import { PixelRingFigure } from './figures/PixelRing'
import { ScanGridFigure } from './figures/ScanGrid'
import { SquashBounceFigure } from './figures/SquashBounce'
import { StackDropFigure } from './figures/StackDrop'
import { StackFlipFigure } from './figures/StackFlip'
import { WaveGridFigure } from './figures/WaveGrid'

// The nine figures, in the order the docs and the Lab show them.
export const loaderVariants = ['pixel-cube', 'wave-grid', 'pixel-orbit', 'helix', 'stack-flip', 'pixel-ring', 'stack-drop', 'scan-grid', 'squash-bounce'] as const
export type LoaderVariant = typeof loaderVariants[number]

const figures: Record<LoaderVariant, ComponentType> = {
  'pixel-cube': PixelCubeFigure,
  'wave-grid': WaveGridFigure,
  'pixel-orbit': PixelOrbitFigure,
  helix: HelixFigure,
  'stack-flip': StackFlipFigure,
  'pixel-ring': PixelRingFigure,
  'stack-drop': StackDropFigure,
  'scan-grid': ScanGridFigure,
  'squash-bounce': SquashBounceFigure,
}

export type LoaderProps = HTMLAttributes<HTMLDivElement> & {
  /**
   * Which of the nine figures to draw (`loaderVariants` lists them, from
   * `pixel-cube` to `squash-bounce`); the stage then carries `data-variant`.
   * Omitted, the stage is bare and shows only its children.
   */
  variant?: LoaderVariant
  /**
   * False pauses every CSS animation inside at its current frame (the stage
   * then carries `data-paused`). Pass false while the loader is off screen.
   */
  running?: boolean
  /**
   * Names the loader for screen readers (`role="img"` with this label).
   * Omitted, the loader is decorative and `aria-hidden`.
   */
  label?: string
}

// A CSS 3D loader: a centred 3D stage that fills its parent (size the
// parent), with pointer events off, drawing one of nine figures. Children
// render after the figure. The ref is the stage div.
export const Loader = forwardRef<HTMLDivElement, LoaderProps>(function Loader({ variant, running = true, label, className, children, ...rest }, ref) {
  const Figure = variant ? figures[variant] : undefined
  return <div ref={ref} className={cx('sl-loader', className)} data-variant={variant} data-paused={running ? undefined : ''} {...a11yLabel(label)} {...rest}>
    {Figure && <Figure />}
    {children}
  </div>
})
