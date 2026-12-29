import { describe, expect, it } from "vitest"
import { monthBefore, monthRange, parseAmount, periodOf, periodQuery, periodText } from "./expense-values"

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

const today = "2026-12-28"
const thisMonth = { from: "2026-12-01", to: today }

describe("monthRange", () => {
  it("ends the current month today, and a past month on its last day", () => {
    expect(monthRange(undefined, today)).toEqual(thisMonth)
    expect(monthRange("2026-12", today)).toEqual(thisMonth)
    expect(monthRange("2026-02", today)).toEqual({ from: "2026-02-01", to: "2026-02-28" })
    expect(monthRange("2024-02", today).to).toBe("2024-02-29")
  })

  it.each(["2027-01", "2026-13", "2026-00", "december", "2026-1"])("falls back to the current month for %j", (month) =>
    expect(monthRange(month, today)).toEqual(thisMonth),
  )
})

describe("monthBefore", () => {
  it("goes back over a new year", () => {
    expect(monthBefore("2026-12-31")).toBe("2026-11")
    expect(monthBefore("2027-01-05")).toBe("2026-12")
  })
})

describe("periodOf", () => {
  it("takes whole days before the month", () => {
    expect(periodOf({ month: "2026-10", from: "2026-10-05", to: "2026-11-05" }, today)).toEqual({ from: "2026-10-05", to: "2026-11-05" })
  })

  it.each([
    {},
    { from: "2026-10-05" },
    { to: "2026-10-05" },
    { from: "2026-11-05", to: "2026-10-05" },
    { from: "soon", to: "2026-02-30" },
  ])("falls back to the month for %j", (params) => {
    expect(periodOf(params, today)).toEqual(thisMonth)
    expect(periodOf({ ...params, month: "2026-10" }, today)).toEqual({ from: "2026-10-01", to: "2026-10-31" })
  })
})

describe.each([
  ["this month", thisMonth, {}, "December 2026"],
  ["another month", { from: "2026-10-01", to: "2026-10-31" }, { month: "2026-10" }, "October 2026"],
  ["days in one year", { from: "2026-10-01", to: "2026-12-28" }, { from: "2026-10-01", to: "2026-12-28" }, "1 Oct to 28 Dec 2026"],
  ["days in two years", { from: "2025-12-20", to: "2026-01-05" }, { from: "2025-12-20", to: "2026-01-05" }, "20 Dec 2025 to 5 Jan 2026"],
  ["one day", { from: "2026-12-05", to: "2026-12-05" }, { from: "2026-12-05", to: "2026-12-05" }, "5 Dec 2026"],
])("%s", (_, range, query, text) => {
  it("has its address and its words", () => {
    expect(periodQuery(range, today)).toEqual(query)
    expect(periodOf(query, today)).toEqual(range)
    expect(periodText(range, today)).toBe(text)
  })
})
