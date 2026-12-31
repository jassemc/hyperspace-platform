import { describe, expect, it } from "vitest"
import { confirmedBookings, dayLine } from "./day-line"

const TUNIS = "Africa/Tunis" // UTC+1
const NOW = Date.parse("2026-12-29T09:00:00Z")
const booking = (time: string, room = "Meeting room") => ({ startsAt: `2026-12-29T${time}:00Z`, room })
const line = (over: Partial<Parameters<typeof dayLine>[0]> = {}) =>
  dayLine({ people: 6, seats: 9, bookings: [booking("13:00")], expected: 2, waiting: 7, ...over }, NOW, TUNIS)

describe("dayLine", () => {
  it("has the four parts, in the order of their sections", () => {
    expect(line()).toEqual([
      { id: "in-the-space", label: "Seats taken", figure: 6, of: "of 9", note: undefined },
      { id: "rooms", label: "Bookings today", figure: 1, note: "next 14:00 Meeting room" },
      { id: "expected", label: "Expected today", figure: 2 },
      { id: "waiting", label: "Waiting for you", figure: 7 },
    ])
  })

  it.each([9, 11])("says when the open space is full (%i people)", (people) => {
    expect(line({ people })[0]).toMatchObject({ figure: people, of: "of 9", note: "full" })
  })

  it("counts the people when the seats are not known", () => {
    expect(line({ seats: null })[0]).toEqual({ id: "in-the-space", label: "People in the space", figure: 6 })
  })

  it("names the soonest booking still to start", () => {
    const bookings = [booking("15:00", "Studio"), booking("08:00"), booking("11:00", "Carthage Room")]

    expect(line({ bookings })[1]).toMatchObject({ figure: 3, note: "next 12:00 Carthage Room" })
  })

  it("says when the last booking has started", () => {
    expect(line({ bookings: [booking("07:00"), booking("09:00")] })[1]).toMatchObject({ figure: 2, note: "no more today" })
  })

  it("adds nothing when there are no bookings", () => {
    expect(line({ bookings: [] })[1]).toEqual({ id: "rooms", label: "Bookings today", figure: 0 })
  })

  it("neither counts nor names a request that is not answered yet", () => {
    const block = (time: string, waiting: boolean) => ({ startMs: Date.parse(booking(time).startsAt), waiting })
    const rooms = [
      { name: "Studio", blocks: [block("10:00", true)] },
      { name: "Meeting room", blocks: [block("13:00", false), block("12:00", true)] },
    ]

    expect(line({ bookings: confirmedBookings({ rooms }) })[1]).toMatchObject({ figure: 1, note: "next 14:00 Meeting room" })
  })

  it("leaves out a part that could not be loaded", () => {
    expect(line({ people: null }).map(({ id }) => id)).toEqual(["rooms", "expected", "waiting"])
    expect(line({ bookings: null, expected: null, waiting: null }).map(({ id }) => id)).toEqual(["in-the-space"])
  })
})
