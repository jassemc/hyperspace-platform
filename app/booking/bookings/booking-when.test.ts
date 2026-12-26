import { describe, expect, it } from "vitest"
import { bookingDuration, bookingWhen } from "./booking-when"

const tz = "Africa/Tunis"
const now = new Date("2026-12-26T10:00:00.000Z")

describe("bookingWhen", () => {
  it("gives the day and the times in the location's zone", () => {
    expect(
      bookingWhen({ startsAt: "2026-12-28T12:00:00.000Z", endsAt: "2026-12-28T13:30:00.000Z" }, tz, now),
    ).toEqual({ day: "Mon 28 Dec", time: "13:00 to 14:30" })
  })

  it("names the year when it is another one", () => {
    expect(
      bookingWhen({ startsAt: "2027-01-04T08:00:00.000Z", endsAt: "2027-01-04T09:00:00.000Z" }, tz, now).day,
    ).toBe("Mon 4 Jan 2027")
  })

  it("names the last day of a booking that ends on another one", () => {
    expect(
      bookingWhen({ startsAt: "2026-12-28T08:00:00.000Z", endsAt: "2026-12-30T17:00:00.000Z" }, tz, now),
    ).toEqual({ day: "Mon 28 Dec", time: "09:00 to Wed 30 Dec, 18:00" })
  })

  it("treats midnight as the end of the same day", () => {
    expect(
      bookingWhen({ startsAt: "2026-12-28T17:00:00.000Z", endsAt: "2026-12-28T23:00:00.000Z" }, tz, now).time,
    ).toBe("18:00 to 00:00")
  })
})

describe("bookingDuration", () => {
  it("gives hours and minutes, and leaves out what is zero", () => {
    const from = "2026-12-28T12:00:00.000Z"
    expect(bookingDuration({ startsAt: from, endsAt: "2026-12-28T13:30:00.000Z" })).toBe("1h 30m")
    expect(bookingDuration({ startsAt: from, endsAt: "2026-12-28T14:00:00.000Z" })).toBe("2h")
    expect(bookingDuration({ startsAt: from, endsAt: "2026-12-28T12:45:00.000Z" })).toBe("45m")
  })
})
