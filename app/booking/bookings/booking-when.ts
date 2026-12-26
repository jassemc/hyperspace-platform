import { dayKey, formatTimeOfDay } from "@/lib/format"

function shortDay(value: string, timeZone: string, now: Date): string {
  const thisYear = dayKey(value, timeZone).slice(0, 4) === dayKey(now.toISOString(), timeZone).slice(0, 4)
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: thisYear ? undefined : "numeric",
  })
    .format(new Date(value))
    .replace(",", "")
}

/** "Mon 28 Dec" and "13:00 to 14:30", naming the last day when it is another one. */
export function bookingWhen(
  { startsAt, endsAt }: { startsAt: string; endsAt: string },
  timeZone: string,
  now: Date = new Date(),
): { day: string; time: string } {
  // Midnight closes the day it ends, so the last moment decides which day that is.
  const lastMoment = new Date(Date.parse(endsAt) - 1).toISOString()
  const sameDay = dayKey(startsAt, timeZone) === dayKey(lastMoment, timeZone)
  const end = formatTimeOfDay(endsAt, timeZone)
  return {
    day: shortDay(startsAt, timeZone, now),
    time: `${formatTimeOfDay(startsAt, timeZone)} to ${sameDay ? end : `${shortDay(endsAt, timeZone, now)}, ${end}`}`,
  }
}

/** How long it lasts, as "1h 30m". */
export function bookingDuration({ startsAt, endsAt }: Readonly<{ startsAt: string; endsAt: string }>): string {
  const minutes = Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000)
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest}m`
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}
