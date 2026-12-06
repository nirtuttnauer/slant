// Scales for the charts: plain functions from data to pixels. The plot is
// drawn at its measured width (useChartWidth), so one SVG unit is one pixel.

export type LinearScale = {
  (value: number): number
  domain: readonly [number, number]
  range: readonly [number, number]
  ticks: readonly number[]
}

// A step of 1, 2, 2.5 or 5 times a power of ten that splits `span` into about `count` parts.
function niceStep(span: number, count: number) {
  if (!(span > 0)) return 1
  const raw = span / Math.max(1, count)
  const power = 10 ** Math.floor(Math.log10(raw))
  const fraction = raw / power
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10
  return nice * power
}

// Round tick values covering [min, max], about `count` of them, from a nice
// number at or below min to one at or above max.
export function niceTicks(min: number, max: number, count = 4) {
  if (min === max) max = min + 1
  const step = niceStep(max - min, count)
  const start = Math.floor(min / step) * step
  const end = Math.ceil(max / step) * step
  // At large offsets a nice step can be smaller than one representable unit.
  if (start + step === start || end + step === end) return min === max ? [min] : [min, max]
  const ticks: number[] = []
  for (let value = start; value <= end + step / 2; value += step) ticks.push(Number(value.toPrecision(12)))
  return ticks
}

export type LinearScaleOptions = {
  // Keep zero in the domain (the default), so bars and areas grow from a real
  // baseline. False fits the domain to the data alone: a numeric x-axis, a
  // scatter plot's axes, a time axis.
  zero?: boolean
  // A fixed domain, used exactly; the ticks are the nice ones inside it.
  domain?: readonly [number, number]
}

// A value axis: zero is always in the domain unless `zero` is false, so bars
// and areas grow from a real baseline, and the ends are rounded out to the
// nice ticks. A fixed `domain` is kept as given instead.
export function linearScale(values: readonly number[], range: readonly [number, number], count = 4, { zero = true, domain: fixed }: LinearScaleOptions = {}): LinearScale {
  const finite = values.filter(Number.isFinite)
  const low = finite.length ? Math.min(...finite) : 0, high = finite.length ? Math.max(...finite) : 1
  const all = fixed
    ? niceTicks(fixed[0], fixed[1], count)
    : niceTicks(zero ? Math.min(0, low) : low, zero ? Math.max(0, high) : high, count)
  const ticks = fixed ? all.filter(tick => tick >= Math.min(...fixed) - 1e-9 && tick <= Math.max(...fixed) + 1e-9) : all
  const domain = fixed ? [fixed[0], fixed[1]] as const : [ticks[0], ticks[ticks.length - 1]] as const
  const [d0, d1] = domain, [r0, r1] = range
  const scale = ((value: number) => r0 + ((value - d0) / (d1 - d0 || 1)) * (r1 - r0)) as LinearScale
  return Object.assign(scale, { domain, range, ticks })
}

export type BandScale = {
  // The band's left edge and width, and the centre of band `index`.
  start: (index: number) => number
  center: (index: number) => number
  width: number
  // The band under a horizontal position, clamped to the bands.
  indexAt: (x: number) => number
}

// `count` equal bands across [x0, x1] with a gap between them: bar charts.
export function bandScale(count: number, [x0, x1]: readonly [number, number], gap = 6): BandScale {
  const n = Math.max(count, 1)
  const width = Math.max(1, (x1 - x0 - gap * (n - 1)) / n)
  const start = (index: number) => x0 + index * (width + gap)
  return {
    start, width,
    center: index => start(index) + width / 2,
    indexAt: x => Math.min(n - 1, Math.max(0, Math.floor((x - x0 + gap / 2) / (width + gap)))),
  }
}

export type PointScale = {
  (index: number): number
  // The point nearest a horizontal position.
  indexAt: (x: number) => number
}

// `count` evenly spaced points from x0 to x1: line and area charts. One point sits in the middle.
export function pointScale(count: number, [x0, x1]: readonly [number, number]): PointScale {
  const step = count > 1 ? (x1 - x0) / (count - 1) : 0
  const scale = ((index: number) => (count > 1 ? x0 + index * step : (x0 + x1) / 2)) as PointScale
  return Object.assign(scale, {
    indexAt: (x: number) => (count > 1 ? Math.min(count - 1, Math.max(0, Math.round((x - x0) / step))) : 0),
  })
}

// Running totals for stacked series: for each series, the [bottom, top] of
// every category. Missing and negative values add nothing.
export function stack(series: readonly (readonly (number | null)[])[], count: number) {
  const base = new Array<number>(count).fill(0)
  return series.map(values => Array.from({ length: count }, (_, index) => {
    const bottom = base[index]
    base[index] += Math.max(0, values[index] ?? 0)
    return [bottom, base[index]] as const
  }))
}
