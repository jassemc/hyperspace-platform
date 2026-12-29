import type { DateRange } from "@/app/reports/report-range"

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** A real day, as `YYYY-MM-DD`. */
export const isDay = (value: string | null | undefined): value is string =>
  Boolean(value && DAY.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value))

export interface NamedPeriod extends DateRange {
  label: string
}

/** What the accountant asks for: a month for the monthly return, a year for the yearly one. */
export function namedPeriods(today: string): NamedPeriod[] {
  const [year, month] = today.split("-").map(Number)
  const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10)
  return [
    { label: "This month", from: day(year, month - 1, 1), to: day(year, month, 0) },
    { label: "Last month", from: day(year, month - 2, 1), to: day(year, month - 1, 0) },
    { label: "This year", from: `${year}-01-01`, to: `${year}-12-31` },
    { label: "Last year", from: `${year - 1}-01-01`, to: `${year - 1}-12-31` },
  ]
}

/** The period in the address; this year when there is none, or it makes no sense. */
export function periodOf(from: string | null | undefined, to: string | null | undefined, today: string): DateRange {
  if (isDay(from) && isDay(to) && from <= to) return { from, to }
  const year = today.slice(0, 4)
  return { from: `${year}-01-01`, to: `${year}-12-31` }
}
