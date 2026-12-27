import { describe, expect, it } from "vitest"
import { rangeText, toPeriod, toRange } from "./room-period"

const tz = "Africa/Tunis"

describe("toPeriod", () => {
  it("runs from the start of the first day to the end of the last", () => {
    const period = toPeriod({ from: "2027-01-04", to: "2027-01-31" }, tz)
    expect(period).toEqual({ startDate: "2027-01-03T23:00:00.000Z", endDate: "2027-01-31T23:00:00.000Z" })
    expect(toRange(period, tz)).toEqual({ from: "2027-01-04", to: "2027-01-31" })
  })

  it("has no end without a last day", () => {
    expect(toPeriod({ from: "2027-01-04", to: null }, tz).endDate).toBeNull()
  })

  it("keeps the exact time of a day that was not changed", () => {
    const old = { startDate: "2027-01-04T08:00:00.000Z", endDate: "2027-01-31T17:00:00.000Z" }
    expect(toPeriod({ from: "2027-01-04", to: "2027-02-10" }, tz, old)).toEqual({ startDate: old.startDate, endDate: "2027-02-10T23:00:00.000Z" })
    expect(toPeriod({ from: "2027-01-04", to: "2027-01-31" }, tz, old)).toEqual(old)
  })
})

describe("rangeText", () => {
  it("says the days in words, with an exact time where there is one", () => {
    expect(rangeText(toPeriod({ from: "2027-01-04", to: null }, tz), tz)).toBe("From 4 Jan 2027, no end")
    expect(rangeText(toPeriod({ from: "2027-01-04", to: "2027-01-31" }, tz), tz)).toBe("4 Jan 2027 to 31 Jan 2027")
    expect(rangeText(toPeriod({ from: "2027-01-04", to: "2027-01-04" }, tz), tz)).toBe("4 Jan 2027 only")
    expect(rangeText({ startDate: "2027-01-04T08:00:00.000Z", endDate: null }, tz)).toBe("From 4 Jan 2027 at 09:00, no end")
  })
})
