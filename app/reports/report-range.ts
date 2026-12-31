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

/** Every month a range touches, as the API names them, oldest first. */
export function monthsIn({ from, to }: DateRange): string[] {
  const [year, month] = from.split("-").map(Number)
  const months: string[] = []
  for (let i = 0; ; i++) {
    const name = day(new Date(Date.UTC(year, month - 1 + i, 1))).slice(0, 7)
    if (name > to.slice(0, 7)) return months
    months.push(name)
  }
}

/** Every day of a range, oldest first. */
export function daysIn({ from, to }: DateRange): string[] {
  const days: string[] = []
  const next = new Date(`${from}T00:00:00Z`)
  while (day(next) <= to) {
    days.push(day(next))
    next.setUTCDate(next.getUTCDate() + 1)
  }
  return days
}
