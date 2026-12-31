import type { BookingCalendarDto, BookingDto, CalendarBlockDto } from "@/lib/service/HsService"
import { addDays } from "@/components/booking/calendar/types"
import { dayKey, formatTimeOfDay } from "@/lib/format"
import { wallClockToUtcMs } from "@/lib/slots"

const HOUR = 3_600_000

export interface BoardBlock {
  id: string
  name: string
  startMs: number
  endMs: number
  /** Not answered yet. It holds the room all the same. */
  waiting: boolean
  /** Its people are here. */
  arrived: boolean
  /** Something is left to pay for it. */
  unpaid: boolean
  /** Percentages of the board's width. */
  left: number
  width: number
}

/** A time the room is out of use. */
export interface BoardClosure {
  id: string
  reason: string
  startMs: number
  endMs: number
}

export interface Board {
  timeZone: string
  startMs: number
  endMs: number
  /** The start of every hour drawn. */
  hours: number[]
  /** No room opens today. */
  closed: boolean
  rooms: { id: string; name: string; blocks: BoardBlock[]; closures: BoardClosure[] }[]
}

/** What a board is drawn from: the calendar, or as little of it as this. */
export interface DayCalendar {
  timezone: string
  resources: {
    resource: Pick<BookingCalendarDto["resources"][number]["resource"], "id" | "name">
    days: BookingCalendarDto["resources"][number]["days"]
    blocks: (Omit<CalendarBlockDto, "source" | "arrivedAt" | "unpaidTtc"> &
      Partial<Pick<CalendarBlockDto, "arrivedAt" | "unpaidTtc">>)[]
    closures: BookingCalendarDto["resources"][number]["closures"]
  }[]
}

/** Cancelled bookings and no-shows free the room, so they are not on the board. */
const holdsRoom = (block: Pick<CalendarBlockDto, "status">) =>
  block.status === "pending" || block.status === "confirmed"

/** One day of every room: opening hours, widened to whole hours by any booking outside them. */
export function buildBoard(calendar: DayCalendar, date: string): Board {
  const timeZone = calendar.timezone
  const at = (hhmm: string) => wallClockToUtcMs(date, hhmm, timeZone)
  const dayStart = at("00:00")
  const dayEnd = wallClockToUtcMs(addDays(date, 1), "00:00", timeZone)

  const windows = calendar.resources
    .flatMap(({ days }) => days.filter((day) => day.date === date))
    .flatMap((day) => day.windows)
    .map(({ open, close }) => {
      const start = at(open)
      const end = at(close)
      return { start, end: end > start ? end : dayEnd }
    })

  const rooms = calendar.resources.map(({ resource, blocks, closures }) => ({
    closures,
    id: resource.id,
    name: resource.name,
    blocks: blocks
      .filter(holdsRoom)
      .map((block) => ({
        id: block.bookingId,
        name: block.customerName || block.title || "Booking",
        startMs: Math.max(dayStart, Date.parse(block.startsAt)),
        endMs: Math.min(dayEnd, Date.parse(block.endsAt)),
        waiting: block.status === "pending",
        arrived: Boolean(block.arrivedAt),
        unpaid: (block.unpaidTtc ?? 0) > 0,
      }))
      .filter((block) => block.endMs > block.startMs),
  }))

  const spans = [
    ...windows,
    ...rooms.flatMap((room) => room.blocks.map((b) => ({ start: b.startMs, end: b.endMs }))),
  ]
  if (spans.length === 0) spans.push({ start: at("09:00"), end: at("18:00") })

  const first = Math.min(...spans.map((span) => span.start))
  const last = Math.max(...spans.map((span) => span.end))
  const startMs = dayStart + Math.floor((first - dayStart) / HOUR) * HOUR
  const endMs = dayStart + Math.ceil((last - dayStart) / HOUR) * HOUR
  const share = (ms: number) => (ms / (endMs - startMs)) * 100

  return {
    timeZone,
    startMs,
    endMs,
    hours: Array.from({ length: (endMs - startMs) / HOUR }, (_, i) => startMs + i * HOUR),
    closed: windows.length === 0,
    rooms: rooms.map((room) => ({
      ...room,
      blocks: room.blocks.map((block) => ({
        ...block,
        left: share(block.startMs - startMs),
        width: share(block.endMs - block.startMs),
      })),
      // Cut to the hours drawn: a room can be out of use for weeks.
      closures: room.closures
        .map(({ id, reason, startsAt, endsAt }) => ({
          id,
          reason,
          startMs: Math.max(startMs, Date.parse(startsAt)),
          endMs: Math.min(endMs, Date.parse(endsAt)),
        }))
        .filter((closure) => closure.endMs > closure.startMs),
    })),
  }
}

/** The phone's version of the board: what is on now or still to come. */
export function nextBookings(board: Board, nowMs: number, count = 5) {
  return board.rooms
    .flatMap((room) => room.blocks.map((block) => ({ ...block, room: room.name })))
    .filter((block) => block.endMs > nowMs)
    .toSorted((a, b) => a.startMs - b.startMs)
    .slice(0, count)
}

/** Soonest start first. One whose start has passed still needs an answer, so it stays. */
export function orderRequests(requests: BookingDto[]): BookingDto[] {
  return requests.toSorted((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
}

/**
 * The request on screen. One being answered stays, whatever a refresh brings:
 * swapping it would close the question and lose what was typed.
 */
export function currentRequest<T extends { id: string }>(
  requests: T[] | null,
  pickedId: string | null,
  answering: T | null,
): T | undefined {
  return answering ?? requests?.find((request) => request.id === pickedId) ?? requests?.[0]
}

export const requestCustomer = ({ member, company, title }: Pick<BookingDto, "member" | "company" | "title">): string =>
  member?.fullName || company?.name || title || "Booking"

/** "Today, 13:00 to 14:30", "Tomorrow, …", "Mon 4 Jan, …". */
export function requestWhen(
  { startsAt, endsAt }: Pick<BookingDto, "startsAt" | "endsAt">,
  today: string,
  timeZone: string,
): string {
  const key = dayKey(startsAt, timeZone)
  const day =
    key === today
      ? "Today"
      : key === addDays(today, 1)
        ? "Tomorrow"
        : new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short" })
            .format(new Date(startsAt))
            .replace(",", "")
  return `${day}, ${formatTimeOfDay(startsAt, timeZone)} to ${formatTimeOfDay(endsAt, timeZone)}`
}
