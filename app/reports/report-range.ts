export interface DateRange {
  from: string
  to: string
}

const day = (date: Date) => date.toISOString().slice(0, 10)

/** This month so far and the months before it, `months` in all. */
export function wholeMonths(today: string, months: number): DateRange {
  const [year, month] = today.split("-").map(Number)
  return { from: day(new Date(Date.UTC(year, month - months, 1))), to: today }
}

/** The last `days` days, today included. */
export function lastDays(today: string, days: number): DateRange {
  const start = new Date(`${today}T00:00:00Z`)
  start.setUTCDate(start.getUTCDate() - days + 1)
  return { from: day(start), to: today }
}

/** "December 2026" for the API's `2026-12`. */
export function monthYear(month: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" }).format(
    new Date(`${month}-01T00:00:00Z`),
  )
}
