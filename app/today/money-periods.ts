const monthName = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long" }).format(date)
const day = (date: Date) => date.toISOString().slice(0, 10)

/** This month so far, and the same days of the month before, for a `YYYY-MM-DD` today. */
export function moneyPeriods(today: string) {
  const [year, month, date] = today.split("-").map(Number)
  const first = new Date(Date.UTC(year, month - 1, 1))
  const firstBefore = new Date(Date.UTC(year, month - 2, 1))
  const daysBefore = new Date(Date.UTC(year, month - 1, 0)).getUTCDate()
  const shorter = date > daysBefore

  return {
    month: monthName(first),
    today: { from: today, to: today },
    soFar: { from: day(first), to: today },
    before: {
      from: day(firstBefore),
      to: day(new Date(Date.UTC(year, month - 2, Math.min(date, daysBefore)))),
    },
    beforeLabel: `${shorter ? "in all of" : "by the same day in"} ${monthName(firstBefore)}`,
  }
}
