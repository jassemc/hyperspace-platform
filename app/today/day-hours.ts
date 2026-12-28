import { addDays } from "@/components/booking/calendar/types"
import { formatTimeOfDay } from "@/lib/format"
import type { OccupancyBucketDto, TimeWindowDto } from "@/lib/service/HsService"
import { wallClockToUtcMs } from "@/lib/slots"

const HOUR = 3_600_000

export interface HourOfDay {
  /** "09:00" */
  from: string
  to: string
  /** The most who were there at once. */
  people: number
  when: "over" | "now" | "later"
}

/** The opening hours of a day, longer when somebody was there outside them. None while nobody has come. */
export function dayHours(
  buckets: Pick<OccupancyBucketDto, "bucket" | "concurrent">[],
  { date, timeZone, windows }: { date: string; timeZone: string; windows: Pick<TimeWindowDto, "open" | "close">[] },
  now: number,
): HourOfDay[] {
  const hours = buckets.map(({ bucket, concurrent }) => ({ startMs: Date.parse(bucket), people: concurrent }))
  const withPeople = hours.filter(({ people }) => people > 0)
  if (withPeople.length === 0) return []

  const open = windows.map((window) => {
    const start = wallClockToUtcMs(date, window.open, timeZone)
    const end = wallClockToUtcMs(date, window.close, timeZone)
    return { start, end: end > start ? end : wallClockToUtcMs(addDays(date, 1), "00:00", timeZone) }
  })
  const first = Math.min(withPeople[0].startMs, ...open.map(({ start }) => start))
  const last = Math.max(withPeople[withPeople.length - 1].startMs + HOUR, ...open.map(({ end }) => end))
  const time = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), timeZone)
  return hours
    .filter(({ startMs }) => startMs + HOUR > first && startMs < last)
    .map(({ startMs, people }) => ({
      from: time(startMs),
      to: time(startMs + HOUR),
      people,
      when: now >= startMs + HOUR ? "over" : now >= startMs ? "now" : "later",
    }))
}

/** The first of the hours with the most people. */
export const busiest = (hours: HourOfDay[]) =>
  hours.reduce((most, hour) => (hour.people > most.people ? hour : most), hours[0])

/** "Most people at once: 5, from 10:00 to 11:00." */
export function hoursText(hours: HourOfDay[]): string {
  const { people, from, to } = busiest(hours)
  return `Most people at once: ${people}, from ${from} to ${to}.`
}
