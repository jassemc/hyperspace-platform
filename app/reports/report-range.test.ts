import { describe, expect, it } from "vitest"
import { lastDays, wholeMonths } from "./report-range"

describe("wholeMonths", () => {
  it("starts on the first of a month, so no month is counted in part", () => {
    expect(wholeMonths("2026-12-26", 6)).toEqual({ from: "2026-07-01", to: "2026-12-26" })
  })

  it("crosses a year from a 31st without skipping a month", () => {
    expect(wholeMonths("2027-03-31", 6)).toEqual({ from: "2026-10-01", to: "2027-03-31" })
  })
})

describe("lastDays", () => {
  it("counts today as one of them", () => {
    expect(lastDays("2026-12-26", 30)).toEqual({ from: "2026-11-27", to: "2026-12-26" })
  })
})
