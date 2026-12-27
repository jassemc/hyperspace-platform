import { describe, expect, it } from "vitest"
import { closedDaysInOrder, closedDaysProblem, closedDaysText, hoursProblem, readClosedDays, readHours } from "./opening-hours"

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

describe("closedDaysText", () => {
  const text = (from: string, to: string, yearly: boolean) => closedDaysText({ from, to, yearly })

  it("names no year when it comes back every year", () => {
    expect(text("2026-03-20", "", true)).toBe("20 March")
    expect(text("2026-03-20", "2026-03-20", true)).toBe("20 March")
    expect(text("2026-08-01", "2026-08-15", true)).toBe("1 to 15 August")
    expect(text("2026-12-24", "2027-01-02", true)).toBe("24 December to 2 January")
  })

  it("names the year when it is only once", () => {
    expect(text("2027-01-11", "", false)).toBe("11 January 2027")
    expect(text("2027-01-11", "2027-01-13", false)).toBe("11 to 13 January 2027")
    expect(text("2027-01-30", "2027-02-02", false)).toBe("30 January to 2 February 2027")
    expect(text("2026-12-24", "2027-01-02", false)).toBe("24 December 2026 to 2 January 2027")
  })
})

it("closedDaysInOrder follows the calendar, whatever year it was entered in, with single closings last", () => {
  const row = (from: string, yearly = true) => ({ from, to: from, description: from, yearly })
  const rows = [row("2026-10-15"), row("2027-01-11", false), row("2027-01-01"), row("2025-03-20")]
  expect(closedDaysInOrder(rows).map(({ from }) => from)).toEqual(["2027-01-01", "2025-03-20", "2026-10-15", "2027-01-11"])
})
