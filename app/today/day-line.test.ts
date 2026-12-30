import { describe, expect, it } from "vitest"
import { confirmedBookings, dayLine } from "./day-line"

const TUNIS = "Africa/Tunis" // UTC+1
const NOW = Date.parse("2026-12-29T09:00:00Z")
const booking = (time: string, room = "Meeting room") => ({ startsAt: `2026-12-29T${time}:00Z`, room })
const line = (over: Partial<Parameters<typeof dayLine>[0]> = {}) =>
  dayLine({ people: 6, seats: 9, bookings: [booking("13:00")], expected: 2, waiting: 7, ...over }, NOW, TUNIS)

describe("dayLine", () => {
  it("writes the four parts", () => {
    expect(line()).toEqual(["6 of 9 seats taken", "1 booking today, next 14:00 Meeting room", "2 expected", "7 waiting"])
  })

  it("says when the open space is full", () => {
    expect(line({ people: 9 })[0]).toBe("9 of 9 seats taken, full")
    expect(line({ people: 11 })[0]).toBe("11 people for 9 seats, full")
  })

  it("counts the people when the seats are not known", () => {
    expect(line({ seats: null })[0]).toBe("6 people in the space")
    expect(line({ people: 1, seats: null })[0]).toBe("1 person in the space")
  })

  it("names the soonest booking still to start", () => {
    const bookings = [booking("15:00", "Studio"), booking("08:00"), booking("11:00", "Carthage Room")]

    expect(line({ bookings })[1]).toBe("3 bookings today, next 12:00 Carthage Room")
  })

  it("says when the last booking has started", () => {
    expect(line({ bookings: [booking("07:00"), booking("09:00")] })[1]).toBe("2 bookings today, no more today")
  })

  it("says there are no bookings", () => {
    expect(line({ bookings: [] })[1]).toBe("No bookings today")
  })

  it("neither counts nor names a request that is not answered yet", () => {
    const block = (time: string, waiting: boolean) => ({ startMs: Date.parse(booking(time).startsAt), waiting })
    const rooms = [
      { name: "Studio", blocks: [block("10:00", true)] },
      { name: "Meeting room", blocks: [block("13:00", false), block("12:00", true)] },
    ]

    expect(line({ bookings: confirmedBookings({ rooms }) })[1]).toBe("1 booking today, next 14:00 Meeting room")
  })

  it("leaves out a part that could not be loaded", () => {
    expect(line({ people: null })).toEqual(["1 booking today, next 14:00 Meeting room", "2 expected", "7 waiting"])
    expect(line({ bookings: null, expected: null, waiting: null })).toEqual(["6 of 9 seats taken"])
  })
})
