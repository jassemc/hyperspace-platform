import { describe, expect, it } from "vitest"
import type { MembershipDto } from "@/lib/service/HsService"
import { dayMonth, daysLate, endingSoon, quietFor, thenPlan } from "./waiting"

describe("endingSoon", () => {
  const membership = (id: string, endsAt: string, cancelledAt: string | null = null) =>
    ({ id, endsAt, cancelledAt }) as MembershipDto

  it("marks the ones that are leaving, in the order given", () => {
    const rows = endingSoon([
      membership("soon", "2027-01-02", "2026-12-01T00:00:00Z"),
      membership("late", "2027-01-20"),
    ])

    expect(rows.map((row) => [row.membership.id, row.leaving])).toEqual([
      ["soon", true],
      ["late", false],
    ])
  })
})

describe("dayMonth", () => {
  it("reads a calendar date without shifting it", () => {
    expect(dayMonth("2027-01-10")).toBe("10 January")
  })
})

describe("daysLate", () => {
  it("counts calendar days since the due date", () => {
    expect(daysLate("2026-12-14", "2026-12-26")).toBe("12 days late")
    expect(daysLate("2026-12-25", "2026-12-26")).toBe("1 day late")
  })

  it("reads a due date sent with a time as its date", () => {
    expect(daysLate("2026-12-24T00:00:00.000Z", "2026-12-26")).toBe("2 days late")
  })
})

describe("quietFor", () => {
  const now = Date.parse("2026-12-30T12:00:00Z")

  it("counts the full days since the last change", () => {
    expect(quietFor("2026-12-27T11:00:00Z", now)).toBe("quiet for 3 days")
    expect(quietFor("2026-12-18T09:00:00Z", now)).toBe("quiet for 12 days")
  })
})

describe("thenPlan", () => {
  const planned = { planId: "p1", planName: "Full time", cycleNetHt: 300, cycleNetTtc: 357, cycleMonths: 1, priceOnly: false, addedDiscounts: [], removedDiscountIds: [] }

  it("says nothing without a planned change", () => {
    expect(thenPlan(null)).toBe("")
    expect(thenPlan(undefined)).toBe("")
  })

  it("names the plan the renewal bills, with its price and cycle", () => {
    expect(thenPlan(planned)).toBe("then Full time, 357 TND TTC a month")
    expect(thenPlan({ ...planned, cycleMonths: 3 })).toBe("then Full time, 357 TND TTC every 3 months")
  })

  it("gives only the price when the plan stays", () => {
    expect(thenPlan({ ...planned, priceOnly: true })).toBe("then 357 TND TTC a month")
  })
})
