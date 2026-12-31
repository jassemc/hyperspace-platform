import { formatTimeOfDay, formatTtc } from "@/lib/format"
import type { ExpectedReasonDto, TomorrowDto } from "@/lib/service/HsService"

/** Why somebody is expected today, in a few words. */
export function reasonText(reason: ExpectedReasonDto, timeZone: string): string {
  switch (reason.kind) {
    case "booking": {
      const time = (at: string | null) => formatTimeOfDay(at, timeZone)
      const unpaid = reason.unpaidTtc > 0 ? `, ${formatTtc(reason.unpaidTtc)} unpaid` : ""
      return `${reason.label} ${time(reason.startsAt)} to ${time(reason.endsAt)}${unpaid}`
    }
    case "trial_request":
      return "Asked for a trial day"
    case "membership_start":
      return `${reason.label} starts today`
    case "day_pass":
      return reason.paid ? "Day pass for today" : "Day pass for today, not paid yet"
  }
}

export function tomorrowText(tomorrow: TomorrowDto, timeZone: string): string | null {
  const { bookings, firstStartsAt, membershipsStarting, dayPasses, trialRequests, closed } = tomorrow
  const booked =
    bookings > 0 && `${counted(bookings, "booking", "bookings")}, the first at ${formatTimeOfDay(firstStartsAt, timeZone)}.`
  const others = [
    membershipsStarting > 0 && `${counted(membershipsStarting, "membership starts", "memberships start")}.`,
    dayPasses > 0 && `${counted(dayPasses, "day pass", "day passes")}.`,
    trialRequests > 0 && `${counted(trialRequests, "trial day", "trial days")} asked for.`,
  ].filter(Boolean)

  // A closed day with nothing on it needs no line.
  if (closed && !booked && others.length === 0) return null
  if (closed) return ["Closed tomorrow.", booked, ...others].filter(Boolean).join(" ")
  if (!booked && others.length === 0) return "Tomorrow: nothing booked yet."
  return [`Tomorrow: ${booked || "no bookings yet."}`, ...others].join(" ")
}

const counted = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`
