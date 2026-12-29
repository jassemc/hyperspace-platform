import { describe, expect, it } from "vitest"
import { chosenDays, monthOptions, monthRange, parseAmount } from "./expense-values"

describe("parseAmount", () => {
  it.each([
    ["86.4", 86.4],
    ["86,400", 86.4],
    [" 120 ", 120],
    ["1 200,5", 1200.5],
    ["1\u00a0200", 1200],
  ])("reads %j", (typed, amount) => expect(parseAmount(typed)).toBe(amount))

  it.each(["", "0", "0,000", "-5", "abc", "1.2345", "1,200.5", "12 TND", "1e3"])("refuses %j", (typed) =>
    expect(parseAmount(typed)).toBeNull(),
  )
})

describe("monthRange", () => {
  const today = "2026-12-28"
  const current = { from: "2026-12-01", to: today, month: "2026-12" }

  it("ends the current month today, and a past month on its last day", () => {
    expect(monthRange(undefined, today)).toEqual(current)
    expect(monthRange("2026-12", today)).toEqual(current)
    expect(monthRange("2026-02", today)).toEqual({ from: "2026-02-01", to: "2026-02-28", month: "2026-02" })
    expect(monthRange("2024-02", today).to).toBe("2024-02-29")
  })

  it.each(["2027-01", "2026-13", "2026-00", "december", "2026-1"])("falls back to the current month for %j", (month) =>
    expect(monthRange(month, today)).toEqual(current),
  )
})

describe("chosenDays", () => {
  it("reads the filter's instants as whole days in Tunis", () => {
    expect(chosenDays("2026-11-14T23:00:00.000Z", "2026-12-10T23:00:00.000Z")).toEqual({ from: "2026-11-15", to: "2026-12-10" })
    expect(chosenDays("2026-12-04T23:00:00.000Z", "2026-12-05T23:00:00.000Z")).toEqual({ from: "2026-12-05", to: "2026-12-05" })
  })

  it.each([
    [undefined, undefined],
    ["2026-11-14T23:00:00.000Z", undefined],
    [undefined, "2026-12-10T23:00:00.000Z"],
    ["2026-12-10T23:00:00.000Z", "2026-11-14T23:00:00.000Z"],
    ["soon", "later"],
  ])("leaves it to the month for %j to %j", (from, to) => expect(chosenDays(from, to)).toBeNull())
})

describe("monthOptions", () => {
  it("goes back two years from this month", () => {
    const months = monthOptions("2026-12", "2026-12-28")
    expect(months).toHaveLength(24)
    expect(months[0]).toBe("2026-12")
    expect(months.at(-1)).toBe("2025-01")
  })

  it("adds nothing while other dates are chosen", () => {
    expect(monthOptions(null, "2026-12-28")).toHaveLength(24)
  })

  it("keeps an older month that is open", () => {
    expect(monthOptions("2023-05", "2026-12-28").at(-1)).toBe("2023-05")
  })
})
