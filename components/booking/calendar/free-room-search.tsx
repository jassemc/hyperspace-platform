import { X } from "lucide-react"
import { bookingDuration } from "@/app/booking/bookings/booking-when"
import { Button } from "@/components/ui/button"
import { formatTimeOfDay } from "@/lib/format"
import type { CalendarDay, CalendarRoom } from "./calendar-day"
import { HALF_HOURS } from "./types"

export interface TimeRange {
  /** Wall clock in the location's zone, "HH:mm". */
  from: string
  to: string
}

/** The next hour today, or the first hour of another day. */
export function firstSearch({ startMs, endMs, timeZone }: Pick<CalendarDay, "startMs" | "endMs" | "timeZone">, now: number): TimeRange {
  const start = formatTimeOfDay(new Date(now > startMs && now < endMs ? now : startMs).toISOString(), timeZone)
  const next = HALF_HOURS.findIndex((time) => time >= start)
  const index = next === -1 ? HALF_HOURS.length : next
  // The last start that leaves a whole hour before midnight.
  return timesFrom(Math.min(index, HALF_HOURS.length - 3))
}

const timesFrom = (index: number): TimeRange => ({
  from: HALF_HOURS[index],
  to: HALF_HOURS[Math.min(index + 2, HALF_HOURS.length - 1)],
})

/** Moving the start past the end moves the end along. */
export function withFrom(range: TimeRange, from: string): TimeRange {
  return from < range.to ? { ...range, from } : timesFrom(HALF_HOURS.indexOf(from))
}

/** "bookings of 30m to 2h", with whichever limit the room has. */
export function lengthLimits({ minMin, maxMin }: Pick<CalendarRoom, "minMin" | "maxMin">): string {
  const length = (minutes: number) =>
    bookingDuration({ startsAt: new Date(0).toISOString(), endsAt: new Date(minutes * 60_000).toISOString() })
  if (minMin && maxMin) return `bookings of ${length(minMin)} to ${length(maxMin)}`
  return minMin ? `bookings of ${length(minMin)} or more` : `bookings of up to ${length(maxMin ?? 0)}`
}

const field =
  "h-11 rounded-lg border-2 border-white bg-white px-2 text-base font-bold text-foreground focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"

/** "Which room is free from ten to twelve?", for someone at the desk or on the phone. */
export function FreeRoomSearch({
  search,
  canBook,
  onChange,
  onStart,
}: Readonly<{
  search: TimeRange | null
  /** Something on this day is still free. */
  canBook: boolean
  onChange: (range: TimeRange | null) => void
  onStart: () => void
}>) {
  if (!search)
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-4">
        <Button variant="sky" size="touch" onClick={onStart}>
          Find a free room
        </Button>
        {canBook && <p className="hidden md:block">Or click a free time to book it.</p>}
      </div>
    )
  return (
    <div role="group" aria-label="Find a free room" className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-4">
      <span className="font-bold">Free from</span>
      <select
        aria-label="From"
        autoFocus
        className={field}
        value={search.from}
        onChange={(event) => onChange(withFrom(search, event.target.value))}
      >
        {HALF_HOURS.slice(0, -1).map((time) => (
          <option key={time}>{time}</option>
        ))}
      </select>
      <span className="font-bold">to</span>
      <select
        aria-label="To"
        className={field}
        value={search.to}
        onChange={(event) => onChange({ ...search, to: event.target.value })}
      >
        {HALF_HOURS.filter((time) => time > search.from).map((time) => (
          <option key={time}>{time}</option>
        ))}
      </select>
      <Button variant="sky" size="touch" onClick={() => onChange(null)}>
        <X /> Show every room
      </Button>
    </div>
  )
}
