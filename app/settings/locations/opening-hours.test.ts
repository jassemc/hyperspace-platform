import { describe, expect, it } from "vitest"
import { hoursProblem, readClosedDays, readHours } from "./opening-hours"

describe("readHours", () => {
  it("keeps a day with a break and leaves closed days out", () => {
    const hours = { mon: [{ open: "09:00", close: "12:00" }, { open: "14:00", close: "18:00" }], sun: [] }
    expect(readHours(JSON.stringify(hours))).toEqual({ mon: hours.mon })
  })

  it("is closed all week rather than unknown when no day is open", () => {
    expect(readHours("{}")).toEqual({})
    expect(readHours("nonsense")).toBeUndefined()
  })
})

describe("hoursProblem", () => {
  it.each([
    [[{ open: "09:00", close: "18:00" }], null],
    [[{ open: "18:00", close: "09:00" }], "Monday closes before it opens."],
    [[{ open: "14:00", close: "18:00" }, { open: "09:00", close: "15:00" }], "The times on Monday overlap."],
  ])("%j", (windows, problem) => {
    expect(hoursProblem({ mon: windows })).toBe(problem)
  })
})

describe("readClosedDays", () => {
  it("keeps what repeats every year, and makes one day of a missing end", () => {
    const rows = [
      { from: "2026-03-20", to: "2026-03-20", description: "Independence Day", yearly: true },
      { from: "2026-08-01", to: "", description: " ", yearly: false },
      { from: "", to: "", description: "nothing chosen", yearly: false },
    ]
    expect(readClosedDays(JSON.stringify(rows))).toEqual([
      { from: "2026-03-20", to: "2026-03-20", description: "Independence Day", occurrence: "yearly" },
      { from: "2026-08-01", to: "2026-08-01", description: "Closed" },
    ])
  })
})
