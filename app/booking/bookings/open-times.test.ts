import { describe, expect, it } from "vitest"
import { availabilityOf, freeFrom, nextFreeDay, openTimes, timeProblem, timeWarning, wholeMonth } from "./open-times"

const days = [
  { date: "2027-01-04", windows: [{ open: "09:00", close: "12:00" }, { open: "14:15", close: "16:00" }] },
  { date: "2027-01-10", windows: [] },
  { date: "2027-01-11", windows: [{ open: "18:00", close: "24:00" }] },
]

describe("openTimes", () => {
  it("lets a booking start while the room is open, at the opening off the half hour too", () => {
    expect(openTimes(days, "2027-01-04", "start")).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "14:15", "14:30", "15:00", "15:30"])
  })
  it("lets it end up to the closing", () => {
    expect(openTimes(days, "2027-01-04", "end")).toEqual(["09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "14:30", "15:00", "15:30", "16:00"])
  })
  it("offers every time on a closed or unknown day, where none would be left to correct", () => {
    expect(openTimes(days, "2027-01-10", "start")).toHaveLength(48)
    expect(openTimes(undefined, "2027-01-04", "start")).toHaveLength(48)
  })
  it("offers midnight as the last end of a day that closes then", () => {
    expect(openTimes(days, "2027-01-11", "end").slice(-2)).toEqual(["23:30", "00:00"])
    expect(openTimes(days, "2027-01-11", "start").at(-1)).toBe("23:30")
  })
})

describe("timeProblem", () => {
  const bookings = [
    { startsAt: "2027-01-04T10:00:00Z", endsAt: "2027-01-04T11:00:00Z", status: "confirmed" as const },
    { startsAt: "2027-01-04T15:00:00Z", endsAt: "2027-01-04T15:30:00Z", status: "pending" as const },
  ]
  const on = (start: string, end: string, day = "2027-01-04", lastDay = day) =>
    timeProblem({ days, bookings }, { startsAt: `${day}T${start}`, endsAt: end && `${lastDay}T${end}` }, "UTC")

  it("has nothing to say about a free time, right after a booking too", () => {
    expect(on("09:00", "10:00")).toBeNull()
    expect(on("11:00", "12:00")).toBeNull()
  })
  it("names the booking or the request in the way", () => {
    expect(on("10:30", "11:30")).toBe("Already booked from 10:00 to 11:00. Choose another time.")
    expect(on("09:00", "12:00")).toBe("Already booked from 10:00 to 11:00. Choose another time.")
    expect(on("14:30", "16:00")).toBe("A request is waiting for 15:00 to 15:30. Answer it first, or choose another time.")
  })
  it("sends staff to the bookings, not to another time, when an earlier try may be the one in the way", () => {
    const doubt = (start: string, end: string) =>
      timeProblem({ days, bookings }, { startsAt: `2027-01-04T${start}`, endsAt: `2027-01-04T${end}` }, "UTC", true)
    expect(doubt("10:00", "11:00")).toBe("Booked from 10:00 to 11:00 now, maybe by this booking. Look at the bookings first.")
    expect(doubt("09:00", "10:00")).toBeNull()
    expect(doubt("15:00", "15:30")).toBe(on("15:00", "15:30"))
  })
  it("says the room is blocked, not booked", () => {
    const say = (endsAt: string) =>
      timeProblem(
        { days, bookings: [{ startsAt: "2027-01-04T10:00:00Z", endsAt, status: "confirmed", blocked: true }] },
        { startsAt: "2027-01-04T10:00", endsAt: "2027-01-04T11:00" },
        "UTC",
      )
    expect(say("2027-01-04T12:00:00Z")).toBe("The room is blocked from 10:00 to 12:00. Choose another time.")
    expect(say("2027-01-06T12:00:00Z")).toBe("The room is blocked at this time. Choose another day or another room.")
  })
  it("gives the hours of the location, whatever the zone here", () => {
    const clash = timeProblem({ days, bookings }, { startsAt: "2027-01-04T11:30", endsAt: "2027-01-04T12:00" }, "Africa/Tunis")
    expect(clash).toBe("Already booked from 11:00 to 12:00. Choose another time.")
  })
  it("refuses a time outside one stretch of opening hours", () => {
    const hours = "The room is open 09:00 to 12:00, 14:15 to 16:00 that day."
    expect(on("08:30", "10:00")).toBe(hours)
    expect(on("11:00", "15:00")).toBe(hours)
    expect(on("11:00", "00:30", "2027-01-04", "2027-01-05")).toBe(hours)
    expect(on("09:00", "10:00", "2027-01-10")).toBe("The room is closed that day. Choose another day.")
  })
  it("takes an end at midnight when the room is open until then", () => {
    expect(on("22:00", "00:00", "2027-01-11", "2027-01-12")).toBeNull()
    expect(on("23:30", "00:30", "2027-01-11", "2027-01-12")).toMatch(/^The room is open/)
  })
  it("has nothing to say about a time that is over, which staff may record", () => {
    expect(timeProblem({ days, bookings }, { startsAt: "2020-01-06T09:00", endsAt: "2020-01-06T10:00" }, "UTC")).toBeNull()
  })
  it("does not judge a day it does not know, half a pair, or no time", () => {
    expect(on("03:00", "04:00", "2027-02-01")).toBeNull()
    expect(on("03:00", "")).toBeNull()
    expect(timeProblem(null, { startsAt: "2027-01-04T10:00", endsAt: "2027-01-04T11:00" }, "UTC")).toBeNull()
    expect(timeProblem({ days, bookings }, null, "UTC")).toBeNull()
  })
})

describe("wholeMonth", () => {
  const open = { date: "2027-02-01", windows: [{ open: "09:00", close: "18:00" }] }

  it("adds the days the API leaves out, because the room is closed then", () => {
    const month = wholeMonth([open], "2027-02")
    expect(month).toHaveLength(28)
    expect(month[0]).toBe(open)
    expect(month[6]).toEqual({ date: "2027-02-07", windows: [] })
  })
  it("marks a time on such a day, and still knows nothing of another month", () => {
    const at = (day: string) =>
      timeProblem({ days: wholeMonth([open], "2027-02"), bookings: [] }, { startsAt: `${day}T10:00`, endsAt: `${day}T11:00` }, "UTC")
    expect(at("2027-02-07")).toBe("The room is closed that day. Choose another day.")
    expect(at("2027-02-01")).toBeNull()
    expect(at("2027-03-07")).toBeNull()
  })
})

describe("availabilityOf", () => {
  const answer = { resourceId: "r-1" }
  it("is the answer about the room that is chosen", () => {
    expect(availabilityOf(answer, "r-1")).toBe(answer)
  })
  it("is never that of the room chosen before", () => {
    expect(availabilityOf(answer, "r-2")).toBeNull()
    expect(availabilityOf(null, "r-1")).toBeNull()
  })
})

describe("a room booked by the day", () => {
  const month = wholeMonth(days, "2027-01")
  const bookings = [{ startsAt: "2027-01-04T10:00:00Z", endsAt: "2027-01-04T11:00:00Z", status: "confirmed" as const }]
  const on = (startsAt: string, endsAt: string) => timeProblem({ days: month, bookings, bookingMode: "daily" }, { startsAt, endsAt }, "UTC")

  it("is not held to the opening hours", () => {
    expect(on("2027-01-11T09:00", "2027-01-11T20:00")).toBeNull()
  })
  it("has to be open on each of the days", () => {
    expect(on("2027-01-11T09:00", "2027-01-12T09:00")).toBeNull()
    expect(on("2027-01-11T09:00", "2027-01-12T20:00")).toBe("The room is closed that day. Choose another day.")
    expect(on("2027-01-10T09:00", "2027-01-10T20:00")).toBe("The room is closed that day. Choose another day.")
  })
  it("still cannot be booked twice", () => {
    expect(on("2027-01-04T09:00", "2027-01-04T20:00")).toMatch(/^Already booked/)
  })
})

describe("freeFrom", () => {
  const now = Date.parse("2027-01-04T10:20:00Z")
  it("offers what is left of today, and all of any other day", () => {
    expect(freeFrom("2027-01-04", "2027-01-04", now)).toBe(now)
    expect(freeFrom("2027-01-03", "2027-01-04", now)).toBe(0)
    expect(freeFrom("2027-01-05", "2027-01-04", now)).toBe(0)
  })
})

describe("nextFreeDay", () => {
  const free = new Map([["2027-01-02", 4], ["2027-01-04", 0], ["2027-01-06", 2], ["2027-02-01", 3]])
  it("is the next one in the month with free time", () => {
    expect(nextFreeDay(free, "2027-01", "2027-01-04", "2027-01-04")).toBe("2027-01-06")
    expect(nextFreeDay(free, "2027-01", "2027-01-01", "2027-01-04")).toBe("2027-01-02")
  })
  it("never sends anyone back to a day that is over", () => {
    expect(nextFreeDay(free, "2027-01", "2027-01-06", "2027-01-04")).toBe("2027-01-06")
    expect(nextFreeDay(new Map([["2027-01-02", 4]]), "2027-01", "2027-01-06", "2027-01-04")).toBeNull()
  })
})

describe("timeWarning", () => {
  const gaps = [{ startsAt: "2027-01-04T11:00:00Z", endsAt: "2027-01-04T11:30:00Z" }]
  const on = (start: string, end: string, day = "2027-01-04") =>
    timeWarning({ gaps, maxAdvanceDays: 7 }, { startsAt: `${day}T${start}`, endsAt: `${day}T${end}` }, "Africa/Tunis", "2026-12-28")

  it("tells of a time inside the gap, in the hours of the location", () => {
    expect(on("12:00", "13:00")).toMatch(/between two bookings/)
    expect(on("12:30", "13:30")).toBeNull()
    expect(on("11:00", "12:00")).toBeNull()
  })
  it("tells of a day further ahead than the limit, not of the last one", () => {
    expect(on("09:00", "10:00")).toBeNull()
    expect(on("09:00", "10:00", "2027-01-05")).toMatch(/further ahead than the 7 days/)
  })
  it("says nothing without rules, or before a time is chosen", () => {
    expect(timeWarning({}, { startsAt: "2030-01-04T09:00", endsAt: "2030-01-04T10:00" }, "UTC", "2026-12-28")).toBeNull()
    expect(timeWarning({ gaps, maxAdvanceDays: 7 }, null, "UTC", "2026-12-28")).toBeNull()
  })
})
