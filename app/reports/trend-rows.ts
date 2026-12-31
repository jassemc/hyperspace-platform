import type { MonthRow } from "./bar-math"
import { monthLabel, shortMonthLabel, type ReportPeriod } from "./report-period"

/** The rows of a chart, named for its axis and its tooltip. `month` holds a day when the period is a single month. */
export function trendRows<Row extends { month: string }>(
  rows: Row[],
  period: ReportPeriod,
  parts: (row: Row) => number[],
): MonthRow[] {
  const label = shortMonthLabel(period)
  const longLabel = monthLabel(period)
  return rows.map((row) => ({
    label: label(row.month),
    longLabel: longLabel(row.month),
    parts: parts(row),
    unfinished: row.month === period.current,
  }))
}

/** What the first column of a table holds. */
export const stepHeader = ({ daily }: ReportPeriod): string => (daily ? "Day" : "Month")
