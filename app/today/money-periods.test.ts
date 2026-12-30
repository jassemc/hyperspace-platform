import { describe, expect, it } from "vitest"
import { moneyPeriods } from "./money-periods"

describe("moneyPeriods", () => {
  it("compares the month so far with the same days of the month before", () => {
    expect(moneyPeriods("2026-12-28")).toEqual({
      month: "December",
      today: { from: "2026-12-28", to: "2026-12-28" },
      soFar: { from: "2026-12-01", to: "2026-12-28" },
      before: { from: "2026-11-01", to: "2026-11-28" },
      beforeLabel: "by the same day in November",
    })
  })

  it("goes back a year in January", () => {
    const { month, before, beforeLabel } = moneyPeriods("2027-01-05")

    expect(month).toBe("January")
    expect(before).toEqual({ from: "2026-12-01", to: "2026-12-05" })
    expect(beforeLabel).toBe("by the same day in December")
  })

  it("stops at the end of a shorter month, and says so", () => {
    const { before, beforeLabel } = moneyPeriods("2027-03-31")

    expect(before).toEqual({ from: "2027-02-01", to: "2027-02-28" })
    expect(beforeLabel).toBe("in all of February")
  })
})
