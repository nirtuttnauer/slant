import type { SlantMessages } from '../../internal'

export type ChartDatum = {
  /** The category: an hour, a day, a name. Read first in the tooltip and announcements. */
  label: string
  /** The value; `null` leaves a gap. */
  value: number | null
}

export type ChartSeries = {
  /** A stable key for the series. */
  id: string
  /** The series name, in the legend, the tooltip, the table and announcements. */
  label: string
  /** One value per category, in the categories' order; `null` leaves a gap. */
  values: readonly (number | null)[]
  /**
   * The categorical colour slot, 1–5 (`--sl-chart-1` … `--sl-chart-5`). By
   * default a series takes the slot of its position, so keep the order stable:
   * colour follows the series, not its rank.
   */
  color?: 1 | 2 | 3 | 4 | 5
  /**
   * An interval per value, `[low, high]` (a confidence interval, a range of
   * runs), drawn as a whisker where the chart supports it (BarChart); `null`
   * draws none.
   */
  intervals?: readonly (readonly [number, number] | null)[]
}

// The charts take one series as `data` (label and value pairs) or several as
// `categories` plus `series`. Either way the drawing code sees the second shape.
export type SeriesInput = {
  data?: readonly ChartDatum[]
  categories?: readonly string[]
  series?: readonly ChartSeries[]
}
export type Normalized = { categories: readonly string[]; series: readonly ChartSeries[]; single: boolean }

export function normalizeSeries({ data, categories, series }: SeriesInput, label: string): Normalized {
  if (series?.length) {
    const count = Math.max(categories?.length ?? 0, ...series.map(entry => entry.values.length))
    const names = Array.from({ length: count }, (_, index) => categories?.[index] ?? String(index + 1))
    return { categories: names, series, single: series.length === 1 }
  }
  const rows = data ?? []
  return { categories: rows.map(row => row.label), series: [{ id: 'value', label, values: rows.map(row => row.value) }], single: true }
}

// The categorical palette has five slots; a sixth series repeats nothing and
// draws in the muted line colour instead (fold it into "Other" before that).
export const seriesSlots = 5
// Only `color` is read, so anything with a colour slot will do (ScatterChart's series).
export function seriesColor(series: Pick<ChartSeries, 'color'> & Partial<ChartSeries>, index: number) {
  const slot = series.color ?? index + 1
  return slot >= 1 && slot <= seriesSlots ? `var(--sl-chart-${slot})` : 'var(--sl-line-strong)'
}

export type ValueFormat = (value: number) => string

// A value as the tooltip, the table and announcements say it: the caller's
// format (plain digits by default), then the unit.
export function sayValue(value: number | null, format: ValueFormat, unit: string | undefined, messages: SlantMessages) {
  if (value === null || !Number.isFinite(value)) return messages.chartNoValue
  return unit ? `${format(value)} ${unit}` : format(value)
}

// Short axis numbers: 1,200 → 1.2K.
const compactFormats = new Map<string, Intl.NumberFormat>()
export function compactNumber(value: number, locale = 'en') {
  let formatter = compactFormats.get(locale)
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
    compactFormats.set(locale, formatter)
  }
  return formatter.format(value)
}

// The one-paragraph text summary every chart carries (aria-describedby on its
// plot): how many points it spans, then each series' highest and lowest value.
export function summarize(normalized: Normalized, format: ValueFormat, unit: string | undefined, messages: SlantMessages) {
  const { categories, series, single } = normalized
  if (!categories.length) return messages.chartEmpty
  const parts = [messages.chartPoints(categories.length, categories[0], categories[categories.length - 1])]
  for (const entry of series) {
    let high = -1, low = -1
    entry.values.forEach((value, index) => {
      if (value === null || !Number.isFinite(value)) return
      if (high < 0 || value > (entry.values[high] as number)) high = index
      if (low < 0 || value < (entry.values[low] as number)) low = index
    })
    if (high < 0) continue
    parts.push(messages.chartHighLow(single ? undefined : entry.label,
      sayValue(entry.values[high], format, unit, messages), categories[high],
      sayValue(entry.values[low], format, unit, messages), categories[low]))
  }
  return parts.join(' ')
}
