import { buildBoard, type Board, type BoardBlock, type BoardClosure } from "@/app/today/board"
import { wallClockToUtcMs } from "@/lib/slots"
import type { BookingCalendarDto } from "@/lib/service/HsService"
import { addDays, SLOT_STEP_MIN } from "./types"

const MINUTE = 60_000
const STEP = SLOT_STEP_MIN * MINUTE
/** The API lets staff record a booking that started this long ago, and no longer. */
const GRACE = 15 * MINUTE
/** A shorter gap between two bookings is not offered, whatever the room allows. */
const MIN_GAP_MIN = 60

export interface Span {
  startMs: number
  endMs: number
}

export interface CalendarRoom {
  id: string
  name: string
  seats: number
  /** Never overlapping: the API refuses a second booking of the same time. */
  blocks: BoardBlock[]
  /** When it is out of use. */
  closures: BoardClosure[]
  /** Opens at all that day. */
  opens: boolean
  open: Span[]
  /** The rest of the hours drawn. */
  closed: Span[]
  /** From the first start that can be booked to the end of the gap. */
  free: Span[]
  /** Minutes that must be free from a start for it to be offered. */
  needsMin: number
  minMin: number | null
  maxMin: number | null
}

export interface CalendarDay extends Omit<Board, "rooms"> {
  date: string
  rooms: CalendarRoom[]
}

/** The parts of `from` that none of `taken` covers. */
function without(from: Span[], taken: Span[]): Span[] {
  return taken.reduce(
    (left, cut) =>
      left.flatMap((span) =>
        [
          { startMs: span.startMs, endMs: Math.min(span.endMs, cut.startMs) },
          { startMs: Math.max(span.startMs, cut.endMs), endMs: span.endMs },
        ].filter(({ startMs, endMs }) => endMs > startMs),
      ),
    from,
  )
}

/** One day of every room: what is booked, what is closed, and what can still be booked. */
export function buildDay(calendar: BookingCalendarDto, date: string, now: number): CalendarDay {
  const { rooms, ...board } = buildBoard(calendar, date)
  const { timeZone } = board
  const dayStart = wallClockToUtcMs(date, "00:00", timeZone)
  const dayEnd = wallClockToUtcMs(addDays(date, 1), "00:00", timeZone)
  const halfHour = (ms: number) => dayStart + Math.ceil((ms - dayStart) / STEP) * STEP

  return {
    ...board,
    date,
    rooms: rooms.map((room, index) => {
      const { resource, days } = calendar.resources[index]
      const open = days
        .filter((day) => day.date === date)
        .flatMap((day) => day.windows)
        .map((window) => {
          const startMs = wallClockToUtcMs(date, window.open, timeZone)
          const endMs = wallClockToUtcMs(date, window.close, timeZone)
          return { startMs, endMs: endMs > startMs ? endMs : dayEnd }
        })
      const needsMin = Math.max(resource.minDurationMin ?? 0, MIN_GAP_MIN)
      return {
        ...room,
        seats: resource.capacity,
        opens: open.length > 0,
        open,
        closed: without([{ startMs: board.startMs, endMs: board.endMs }], open),
        free: without(open, [...room.blocks, ...room.closures])
          .map(({ startMs, endMs }) => ({ startMs: halfHour(Math.max(startMs, now - GRACE)), endMs }))
          .filter(({ startMs, endMs }) => endMs - startMs >= needsMin * MINUTE),
        needsMin,
        minMin: resource.minDurationMin ?? null,
        maxMin: resource.maxDurationMin ?? null,
      }
    }),
  }
}

/** The half hour at `ms`, kept where a booking still fits. */
export function startAt(gap: Span, ms: number, needsMin: number): number {
  const steps = Math.floor((ms - gap.startMs) / STEP)
  const last = Math.floor((gap.endMs - needsMin * MINUTE - gap.startMs) / STEP)
  return gap.startMs + Math.max(0, Math.min(steps, last)) * STEP
}

/** The length the form opens with: an hour, unless the room asks for another. */
export function bookingAt(room: Pick<CalendarRoom, "minMin" | "maxMin">, startMs: number): Span {
  const minutes = Math.min(Math.max(room.minMin ?? 0, 60), room.maxMin ?? Infinity)
  return { startMs, endMs: startMs + minutes * MINUTE }
}

/** The rooms free for exactly this time, and those that are free but not booked for that long. */
export function findRooms<Room extends CalendarRoom>(rooms: Room[], wanted: Span) {
  const minutes = (wanted.endMs - wanted.startMs) / MINUTE
  const empty = rooms.filter(
    (room) =>
      room.open.some(({ startMs, endMs }) => startMs <= wanted.startMs && endMs >= wanted.endMs) &&
      ![...room.blocks, ...room.closures].some(({ startMs, endMs }) => startMs < wanted.endMs && endMs > wanted.startMs),
  )
  const fits = (room: Room) => minutes >= (room.minMin ?? 0) && minutes <= (room.maxMin ?? Infinity)
  return { free: empty.filter(fits), otherLength: empty.filter((room) => !fits(room)) }
}

/** What a short list leaves out: "4 more, 2 waiting", so no request hides behind a number. */
export function moreLabel(hidden: { waiting: boolean }[]): string {
  const waiting = hidden.filter((block) => block.waiting).length
  return `${hidden.length} more${waiting > 0 ? `, ${waiting} waiting` : ""}`
}

/** Too long ago to be booked any more. */
export const isOver = (startMs: number, now: number) => startMs < now - GRACE
