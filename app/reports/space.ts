import { DAY_LABELS } from "@/app/settings/locations/location-meta"
import { toInstants } from "@/components/pickers/range-filter"
import { formatAmount } from "@/lib/format"
import type { OccupancyBucketDto, OpenSpaceDto, RoomTypeFiguresDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { counted, shareText } from "./figures-text"
import { duringPeriod, type ReportPeriod } from "./report-period"
import { lastDays, type DateRange } from "./report-range"

export const NO_CHECKINS = "No check-ins in this period."
export const NONE_IN_OPENING_HOURS = "Nobody was checked in during opening hours in this period."

const yesterdayOf = (today: string): string => lastDays(today, 2).from

/** The fewest days to ask for when only the figures as of today are read. */
export function yesterdayAlone(today: string): DateRange {
  const yesterday = yesterdayOf(today)
  return { from: yesterday, to: yesterday }
}

/** The finished days of the period, null when it has none. */
export function spaceRange({ range }: ReportPeriod, today: string): DateRange | null {
  const yesterday = yesterdayOf(today)
  const to = range.to < yesterday ? range.to : yesterday
  return range.from <= to ? { from: range.from, to } : null
}

/** The API counts a day of check-ins in Tunis, its last instant included: the first of the next day would add that day. */
export function firstToLastInstant(days: DateRange): { from: string; to: string } {
  const { fromIso, toIso } = toInstants(days, DEFAULT_TIMEZONE)
  return { from: fromIso, to: new Date(Date.parse(toIso) - 1).toISOString() }
}

/** Those days inside a sentence: "from January to December 2026, up to yesterday". */
export const daysCounted = (period: ReportPeriod): string =>
  `${duringPeriod(period)}${period.holdsCurrent ? ", up to yesterday" : ""}`

export interface OccupancyMonth {
  month: string
  checkins: number
  /** The first one when several had as many people. */
  busiestDay: string | null
  mostAtOnce: number
  /** Of the hot desks of today, at the busiest; at most 1, as more people than desks can be there. */
  share: number | null
}

/** Somebody can be there without a check-in of these days: one from before that was still open. */
export const anyoneThere = (days: OccupancyBucketDto[]): boolean =>
  days.some(({ concurrent, totalCheckins = 0 }) => totalCheckins > 0 || concurrent > 0)

/** One row for each of `months`, out of a bucket for each day. */
export function occupancyByMonth(buckets: OccupancyBucketDto[], months: string[]): OccupancyMonth[] {
  return months.map((month) => {
    const days = buckets.filter(({ bucket }) => bucket.startsWith(month))
    const mostAtOnce = Math.max(0, ...days.map(({ concurrent }) => concurrent))
    const busiest = mostAtOnce > 0 ? days.find(({ concurrent }) => concurrent === mostAtOnce) : undefined
    const capacity = days[0]?.capacity ?? 0
    return {
      month,
      checkins: days.reduce((sum, { totalCheckins = 0 }) => sum + totalCheckins, 0),
      busiestDay: busiest?.bucket.slice(0, 10) ?? null,
      mostAtOnce,
      share: capacity > 0 ? Math.min(mostAtOnce / capacity, 1) : null,
    }
  })
}

/** How full an hour was: 0 for nobody, 4 for every seat taken. */
export function shade(average: number, seats: number): 0 | 1 | 2 | 3 | 4 {
  if (seats <= 0 || average <= 0) return 0
  if (average >= seats) return 4
  if (average <= seats / 4) return 1
  return average <= seats / 2 ? 2 : 3
}

type HoursUsed = Pick<RoomTypeFiguresDto, "paidHours" | "creditHours" | "freeHours">

export const bookedHours = ({ paidHours, creditHours, freeHours }: HoursUsed): number =>
  paidHours + creditHours + freeHours

/** At most 100%: bookings for days before the room was created count, the hours of those days do not. */
export const usedShare = (row: HoursUsed & Pick<RoomTypeFiguresDto, "bookableHours">): string =>
  shareText(Math.min(bookedHours(row), row.bookableHours), row.bookableHours)

export const hours = (value: number): string => formatAmount(Math.round(value * 100) / 100)

export function allSeatsTaken({
  seats,
  daysAtAllSeats,
  openDaysCounted,
  busiestWeekday,
}: Pick<OpenSpaceDto, "seats" | "daysAtAllSeats" | "openDaysCounted" | "busiestWeekday">): string {
  if (openDaysCounted === 0) return "There is no open day to count in this period."
  const reached =
    seats > 0
      ? `Reached ${seats === 1 ? "the 1 seat" : `all ${seats} seats`} on ${daysAtAllSeats} of the ${counted(openDaysCounted, "open day")} counted.`
      : "There are no hot desks, so no hour can be full."
  return busiestWeekday ? `${reached} Busiest: ${DAY_LABELS[busiestWeekday]}.` : reached
}
