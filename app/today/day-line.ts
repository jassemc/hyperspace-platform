import { formatTimeOfDay } from "@/lib/format"
import { seats as seatWords } from "@/components/booking/calendar/seats"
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

/** How the day stands, a part for each thing that could be loaded, in the order of the sections. */
export function dayLine({ people, seats, bookings, expected, waiting }: DayInput, nowMs: number, timeZone: string): string[] {
  return [
    people === null ? null : seatsTaken(people, seats),
    bookings && bookingsToday(bookings, nowMs, timeZone),
    expected === null ? null : `${expected} expected`,
    waiting === null ? null : `${waiting} waiting`,
  ].filter((part) => part !== null)
}

function seatsTaken(people: number, seats: number | null): string {
  if (!seats) return `${people} ${people === 1 ? "person" : "people"} in the space`
  if (people > seats) return `${people} people for ${seatWords(seats)}, full`
  return `${people} of ${seatWords(seats)} taken${people === seats ? ", full" : ""}`
}

function bookingsToday(bookings: NonNullable<DayInput["bookings"]>, nowMs: number, timeZone: string): string {
  if (bookings.length === 0) return "No bookings today"
  const count = `${bookings.length} ${bookings.length === 1 ? "booking" : "bookings"} today`
  const [next] = bookings
    .filter(({ startsAt }) => Date.parse(startsAt) > nowMs)
    .toSorted((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
  return next ? `${count}, next ${formatTimeOfDay(next.startsAt, timeZone)} ${next.room}` : `${count}, no more today`
}
