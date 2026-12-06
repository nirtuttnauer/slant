import { forwardRef } from 'react'
import { Loader, type LoaderProps } from './Loader'

// The nine figures under their 0.1 names, kept for this release as aliases of
// <Loader variant>. Each forwards its ref to the stage, as Loader does.
type FigureProps = Omit<LoaderProps, 'variant'>

/** @deprecated Use `<Loader variant="pixel-cube" />`. */
export const PixelCube = forwardRef<HTMLDivElement, FigureProps>(function PixelCube(props, ref) {
  return <Loader ref={ref} {...props} variant="pixel-cube" />
})

/** @deprecated Use `<Loader variant="wave-grid" />`. */
export const WaveGrid = forwardRef<HTMLDivElement, FigureProps>(function WaveGrid(props, ref) {
  return <Loader ref={ref} {...props} variant="wave-grid" />
})

/** @deprecated Use `<Loader variant="pixel-orbit" />`. */
export const PixelOrbit = forwardRef<HTMLDivElement, FigureProps>(function PixelOrbit(props, ref) {
  return <Loader ref={ref} {...props} variant="pixel-orbit" />
})

/** @deprecated Use `<Loader variant="helix" />`. */
export const Helix = forwardRef<HTMLDivElement, FigureProps>(function Helix(props, ref) {
  return <Loader ref={ref} {...props} variant="helix" />
})

/** @deprecated Use `<Loader variant="stack-flip" />`. */
export const StackFlip = forwardRef<HTMLDivElement, FigureProps>(function StackFlip(props, ref) {
  return <Loader ref={ref} {...props} variant="stack-flip" />
})

/** @deprecated Use `<Loader variant="pixel-ring" />`. */
export const PixelRing = forwardRef<HTMLDivElement, FigureProps>(function PixelRing(props, ref) {
  return <Loader ref={ref} {...props} variant="pixel-ring" />
})

/** @deprecated Use `<Loader variant="stack-drop" />`. */
export const StackDrop = forwardRef<HTMLDivElement, FigureProps>(function StackDrop(props, ref) {
  return <Loader ref={ref} {...props} variant="stack-drop" />
})

/** @deprecated Use `<Loader variant="scan-grid" />`. */
export const ScanGrid = forwardRef<HTMLDivElement, FigureProps>(function ScanGrid(props, ref) {
  return <Loader ref={ref} {...props} variant="scan-grid" />
})

/** @deprecated Use `<Loader variant="squash-bounce" />`. */
export const SquashBounce = forwardRef<HTMLDivElement, FigureProps>(function SquashBounce(props, ref) {
  return <Loader ref={ref} {...props} variant="squash-bounce" />
})
