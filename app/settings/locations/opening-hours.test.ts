import { describe, expect, it } from "vitest"
import { closedDaysProblem, closedDaysText, hoursProblem, readClosedDays, readHours } from "./opening-hours"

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

describe("closedDaysProblem", () => {
  const row = { from: "2026-03-20", to: "", description: "Independence Day", yearly: true }

  it("asks for the dates of a day off that has none, which would be dropped", () => {
    expect(closedDaysProblem([row, { ...row, from: "" }])).toBe("Choose the dates of Independence Day, or remove it.")
    expect(closedDaysProblem([{ ...row, from: "", description: " " }])).toBe("Choose the dates of the new day off, or remove it.")
    expect(closedDaysProblem([row])).toBeNull()
  })
})

it("closedDaysText names one day once", () => {
  expect(closedDaysText({ from: "2026-03-20", to: "" })).toBe("20 Mar 2026")
  expect(closedDaysText({ from: "2026-03-20", to: "2026-03-20" })).toBe("20 Mar 2026")
  expect(closedDaysText({ from: "2026-03-20", to: "2026-03-22" })).toBe("20 Mar 2026 to 22 Mar 2026")
})
