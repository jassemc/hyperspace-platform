import { formatTimeOfDay } from "@/lib/format"
import type { BoardBlock } from "./board"

interface BookedRooms {
  rooms: { name: string; blocks: Pick<BoardBlock, "startMs" | "waiting">[] }[]
}

interface DayInput {
  people: number | null
  seats: number | null
  bookings: { startsAt: string; room: string }[] | null
  expected: number | null
  waiting: number | null
}

/** The board also draws requests: those count as waiting, not as bookings. */
export const confirmedBookings = ({ rooms }: BookedRooms): NonNullable<DayInput["bookings"]> =>
  rooms.flatMap(({ name, blocks }) =>
    blocks
      .filter((block) => !block.waiting)
      .map((block) => ({ startsAt: new Date(block.startMs).toISOString(), room: name })),
  )

export interface DayPart {
  /** The section it leads down to. */
  id: "in-the-space" | "rooms" | "expected" | "waiting"
  label: string
  figure: number
  /** After the figure, in light type. */
  of?: string
  note?: string
}

/** How the day stands, a part for each thing that could be loaded, in the order of the sections. */
export function dayLine({ people, seats, bookings, expected, waiting }: DayInput, nowMs: number, timeZone: string): DayPart[] {
  return [
    people === null ? null : seatsTaken(people, seats),
    bookings && bookingsToday(bookings, nowMs, timeZone),
    expected === null ? null : { id: "expected" as const, label: "Expected today", figure: expected },
    waiting === null ? null : { id: "waiting" as const, label: "Waiting for you", figure: waiting },
  ].filter((part) => part !== null)
}

function seatsTaken(people: number, seats: number | null): DayPart {
  const part = { id: "in-the-space" as const, figure: people }
  if (!seats) return { ...part, label: "People in the space" }
  return { ...part, label: "Seats taken", of: `of ${seats}`, note: people >= seats ? "full" : undefined }
}

function bookingsToday(bookings: NonNullable<DayInput["bookings"]>, nowMs: number, timeZone: string): DayPart {
  const part = { id: "rooms" as const, label: "Bookings today", figure: bookings.length }
  if (bookings.length === 0) return part
  const [next] = bookings
    .filter(({ startsAt }) => Date.parse(startsAt) > nowMs)
    .toSorted((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
  return { ...part, note: next ? `next ${formatTimeOfDay(next.startsAt, timeZone)} ${next.room}` : "no more today" }
}
