import { describe, expect, it } from "vitest"
import { formatCalendarDate } from "@/lib/format"
import { endAfterStartChange, formatRequestedDates, isDateRange } from "./requested-dates"

const day = formatCalendarDate

describe("formatRequestedDates", () => {
  it("is null when no day was asked for", () => {
    expect(formatRequestedDates(null, null)).toBeNull()
  })

  it("shows one day when there is no end, or the end is the start", () => {
    expect(formatRequestedDates("2027-03-01", null)).toBe(day("2027-03-01"))
    expect(formatRequestedDates("2027-03-01", "2027-03-01")).toBe(day("2027-03-01"))
  })

  it("shows both ends of a range", () => {
    expect(formatRequestedDates("2027-03-01", "2027-08-31")).toBe(
      `${day("2027-03-01")} – ${day("2027-08-31")}`
    )
  })
})

describe("isDateRange", () => {
  it("is true only for an end on another day", () => {
    expect(isDateRange("2027-03-01", "2027-08-31")).toBe(true)
    expect(isDateRange("2027-03-01", "2027-03-01")).toBe(false)
    expect(isDateRange("2027-03-01", null)).toBe(false)
    expect(isDateRange(null, null)).toBe(false)
  })
})

describe("endAfterStartChange", () => {
  it("keeps an end on or after the new start", () => {
    expect(endAfterStartChange("2027-03-01", "2027-08-31")).toBe("2027-08-31")
    expect(endAfterStartChange("2027-08-31", "2027-08-31")).toBe("2027-08-31")
  })

  it("clears an end the start has moved past", () => {
    expect(endAfterStartChange("2027-09-01", "2027-08-31")).toBe("")
  })

  it("clears the end along with the start", () => {
    expect(endAfterStartChange("", "2027-08-31")).toBe("")
  })
})
