import { forwardRef } from 'react'
import { LineAreaChart, type LineChartProps } from './LineChart'

export type AreaChartProps = LineChartProps & {
  /**
   * With several series: each area filled down to the zero line, overlapping,
   * or stacked on the series before it, so the top line is the total.
   */
  variant?: 'overlap' | 'stacked'
}

// A LineChart with a soft fill under each line, for one series or several,
// overlapping or stacked. It walks, hovers and reads exactly as LineChart
// does: one tab stop, Left and Right through the categories, Up and Down
// through the series, each step announced. A null value breaks the line and
// its area. Stacked series pile on the series before them, in legend order;
// a missing or negative value adds nothing to the stack.
//
// Physical, like every chart: under dir="rtl" the first point stays on the left.
export const AreaChart = forwardRef<HTMLDivElement, AreaChartProps>(function AreaChart({ variant = 'overlap', ...props }, ref) {
  return <LineAreaChart ref={ref} {...props} kind="area" variant={variant} />
})
