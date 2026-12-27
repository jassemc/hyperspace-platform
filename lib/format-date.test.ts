import { describe, expect, it } from "vitest"
import { formatCalendarDate, formatDate } from "./format"

describe("short dates", () => {
  it("name the month, so day and month cannot be mixed up", () => {
    expect(formatCalendarDate("2027-01-11")).toBe("11 Jan 2027")
    expect(formatDate("2027-01-11T12:00:00Z")).toBe("11 Jan 2027")
  })

  it("are a dash without a date", () => {
    expect(formatCalendarDate("soon")).toBe("-")
    expect(formatDate(null)).toBe("-")
  })
})
