import { daysIn, monthsIn, monthYear, wholeMonths, type DateRange } from "./report-range"

export const REPORT_TABS = ["overview", "money", "running-costs", "people", "opportunities", "space"] as const
export type ReportTab = (typeof REPORT_TABS)[number]

export const TAB_LABELS: Record<ReportTab, string> = {
  overview: "Overview",
  money: "Money",
  "running-costs": "Running costs",
  people: "People",
  opportunities: "Opportunities",
  space: "Space",
}

export const MAX_MONTHS = 36

/** Whole months, named as the API names them: `2026-12`. */
export interface ReportPeriod {
  fromMonth: string
  toMonth: string
  /** Ends today when the last month is still running. */
  range: DateRange
  /** Oldest first. */
  months: string[]
  /** One month is read day by day. */
  daily: boolean
  /** What a chart has a point for: the days of a single month, else the months. */
  steps: string[]
  /** The month still running, in the period or not. */
  current: string
  holdsCurrent: boolean
}

export type QuickChoice = "this-month" | "last-month" | "this-year" | "last-year" | "last-6" | "last-12"

type Param = string | string[] | undefined

export const QUICK_CHOICES: QuickChoice[] = ["this-month", "last-month", "this-year", "last-year", "last-6", "last-12"]
const MONTH = /^20\d{2}-(0[1-9]|1[0-2])$/

const first = (value: Param) => (Array.isArray(value) ? value[0] : value)

export const yearOf = (month: string) => Number(month.slice(0, 4))

function lastDayOf(month: string): string {
  const [year, number] = month.split("-").map(Number)
  return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10)
}

/** The days of one month of the period, up to today in the month still running. */
export const daysOf = (month: string, { range }: Pick<ReportPeriod, "range">): DateRange => ({
  from: `${month}-01`,
  to: range.to.startsWith(month) ? range.to : lastDayOf(month),
})

function monthsLater(month: string, count: number): string {
  return new Date(Date.UTC(yearOf(month), Number(month.slice(5)) - 1 + count, 1)).toISOString().slice(0, 7)
}

function monthsCounted(from: string, to: string): number {
  return (yearOf(to) - yearOf(from)) * 12 + Number(to.slice(5)) - Number(from.slice(5)) + 1
}

/**
 * Months that can be shown: when the end just chosen would leave the other one before it,
 * or too far away, the other one moves.
 */
export function fitMonths({ from, to }: { from: string; to: string }, chosen: "from" | "to"): { from: string; to: string } {
  if (from > to) return chosen === "from" ? { from, to: from } : { from: to, to }
  if (monthsCounted(from, to) <= MAX_MONTHS) return { from, to }
  return chosen === "from" ? { from, to: monthsLater(from, MAX_MONTHS - 1) } : { from: monthsLater(to, 1 - MAX_MONTHS), to }
}

export function readTab(value: Param): ReportTab {
  return REPORT_TABS.find((tab) => tab === first(value)) ?? "overview"
}

/** The months the link names, or this year when they cannot be shown. */
export function readPeriod(from: Param, to: Param, today: string): ReportPeriod {
  const current = today.slice(0, 7)
  const asked = { from: first(from) ?? "", to: first(to) ?? "" }
  const usable =
    MONTH.test(asked.from) &&
    MONTH.test(asked.to) &&
    asked.from <= asked.to &&
    asked.to <= current &&
    monthsCounted(asked.from, asked.to) <= MAX_MONTHS
  const { from: fromMonth, to: toMonth } = usable ? asked : quickChoice("this-year", today)
  const holdsCurrent = toMonth === current
  const range = { from: `${fromMonth}-01`, to: holdsCurrent ? today : lastDayOf(toMonth) }

  return { fromMonth, toMonth, range, ...stepsOf(range), current, holdsCurrent }
}

function stepsOf(range: DateRange): Pick<ReportPeriod, "months" | "daily" | "steps"> {
  const months = monthsIn(range)
  const daily = months.length === 1
  return { months, daily, steps: daily ? daysIn(range) : months }
}

export function quickChoice(choice: QuickChoice, today: string): { from: string; to: string } {
  const current = today.slice(0, 7)
  const year = yearOf(today)
  switch (choice) {
    case "this-month":
      return { from: current, to: current }
    case "last-month":
      return { from: monthsLater(current, -1), to: monthsLater(current, -1) }
    case "this-year":
      return { from: `${year}-01`, to: current }
    case "last-year":
      return { from: `${year - 1}-01`, to: `${year - 1}-12` }
    case "last-6":
      return { from: wholeMonths(today, 6).from.slice(0, 7), to: current }
    case "last-12":
      return { from: wholeMonths(today, 12).from.slice(0, 7), to: current }
  }
}

/** In January this month and this year are the same: the first one is marked. */
export function activeChoice({ fromMonth, toMonth }: ReportPeriod, today: string): QuickChoice | null {
  return (
    QUICK_CHOICES.find((choice) => {
      const { from, to } = quickChoice(choice, today)
      return from === fromMonth && to === toMonth
    }) ?? null
  )
}

const monthName = (month: string) => monthYear(month).split(" ")[0]

/** "January to December 2026, December so far". */
export function periodInWords({ fromMonth, toMonth, holdsCurrent }: ReportPeriod): string {
  if (fromMonth === toMonth) return holdsCurrent ? `${monthYear(toMonth)}, so far` : monthYear(toMonth)
  const start = yearOf(fromMonth) === yearOf(toMonth) ? monthName(fromMonth) : monthYear(fromMonth)
  const words = `${start} to ${monthYear(toMonth)}`
  return holdsCurrent ? `${words}, ${monthName(toMonth)} so far` : words
}

/** What a period is held against: the month before for a single month, else the same months a year before. */
export function periodBefore({ fromMonth, toMonth, current, range, daily, holdsCurrent }: ReportPeriod): ReportPeriod {
  const back = daily ? -1 : -12
  const from = monthsLater(fromMonth, back)
  const to = monthsLater(toMonth, back)
  // A month still running is held against the same days, not against a whole month.
  const sameDay = `${to}${range.to.slice(7)}`
  const end = holdsCurrent && sameDay < lastDayOf(to) ? sameDay : lastDayOf(to)
  const earlier = { from: `${from}-01`, to: end }

  return { fromMonth: from, toMonth: to, range: earlier, ...stepsOf(earlier), current, holdsCurrent: false }
}

/** "November 2026", or "November 2026, up to 10 November" when only its first days count. */
export function comparedWith(earlier: ReportPeriod): string {
  const words = periodInWords(earlier)
  const { to } = earlier.range
  return to === lastDayOf(earlier.toMonth) ? words : `${words}, up to ${Number(to.slice(8))} ${monthName(earlier.toMonth)}`
}

const isDay = (step: string) => step.length > 7

const dayInWords = (day: string) => `${Number(day.slice(8))} ${monthYear(day.slice(0, 7))}`

/** The step before or after a single month, null when it cannot be shown. */
export function monthBeside({ toMonth, current }: Pick<ReportPeriod, "toMonth" | "current">, count: 1 | -1): string | null {
  const month = monthsLater(toMonth, count)
  return month <= current && MONTH.test(month) ? month : null
}

/** "December 2026", or "5 December 2026" for a day. */
export function monthLabel({ current }: ReportPeriod): (month: string) => string {
  return (step) => {
    if (isDay(step)) return dayInWords(step)
    return step === current ? `${monthYear(step)}, so far` : monthYear(step)
  }
}

/** For a chart's axis: "Jan", "Jan 26" when the period touches two years, or "5" for a day. */
export function shortMonthLabel({ fromMonth, toMonth }: ReportPeriod): (month: string) => string {
  const oneYear = yearOf(fromMonth) === yearOf(toMonth)
  return (month) => {
    if (isDay(month)) return String(Number(month.slice(8)))
    const name = monthName(month).slice(0, 3)
    return oneYear ? name : `${name} ${month.slice(2, 4)}`
  }
}

export function reportHref(tab: ReportTab, { fromMonth, toMonth }: Pick<ReportPeriod, "fromMonth" | "toMonth">): string {
  return `/reports?${new URLSearchParams({ tab, from: fromMonth, to: toMonth })}`
}

/** The same, with the tab apart, for a figure that opens it. */
export const tabLink = (tab: ReportTab, period: Pick<ReportPeriod, "fromMonth" | "toMonth">) => ({
  tab,
  href: reportHref(tab, period),
})
