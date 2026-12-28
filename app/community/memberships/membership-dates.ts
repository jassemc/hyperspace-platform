/** "26 Dec 2026", as the date fields write it. */
const longDate = (day: string) =>
  new Date(`${day.slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

/** "26 Dec 2026 until cancelled" */
export const runs = (startsAt: string, endsAt: string) =>
  startsAt && `${longDate(startsAt)} ${endsAt ? `to ${longDate(endsAt)}` : "until cancelled"}`
