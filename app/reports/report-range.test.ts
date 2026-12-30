import { describe, expect, it } from "vitest"
import { lastDays, lastSixMonths, monthsIn, wholeMonths } from "./report-range"

describe("wholeMonths", () => {
  it("starts on the first of a month, so no month is counted in part", () => {
    expect(wholeMonths("2026-12-26", 6)).toEqual({ from: "2026-07-01", to: "2026-12-26" })
  })

  it("crosses a year from a 31st without skipping a month", () => {
    expect(wholeMonths("2027-03-31", 6)).toEqual({ from: "2026-10-01", to: "2027-03-31" })
  })
})

describe("lastSixMonths", () => {
  const { range, current, label } = lastSixMonths("2027-01-15")

  it("ends with the month still running", () => {
    expect(range).toEqual({ from: "2026-08-01", to: "2027-01-15" })
    expect(current).toBe("2027-01")
  })

  it("says of that month only that it is not over", () => {
    expect(label("2027-01")).toBe("January 2027, so far")
    expect(label("2026-12")).toBe("December 2026")
    expect(label("2026-01")).toBe("January 2026")
  })
})

describe("lastDays", () => {
  it("counts today as one of them", () => {
    expect(lastDays("2026-12-26", 30)).toEqual({ from: "2026-11-27", to: "2026-12-26" })
  })
})

describe("monthsIn", () => {
  it("names every month, so one without charges is not left out", () => {
    expect(monthsIn({ from: "2026-11-01", to: "2027-01-05" })).toEqual(["2026-11", "2026-12", "2027-01"])
  })
})
