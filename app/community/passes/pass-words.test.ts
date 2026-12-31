import { describe, expect, it } from "vitest"
import { halfDaysUsed, PASS_PAYMENT, PASS_STATUS_TABS } from "./pass-words"

describe("a day pass in words", () => {
  it("says how many half-days are used", () => {
    expect(halfDaysUsed({ halfDays: 2, halfDaysUsed: 1, payment: "paid" })).toBe("1 of 2 used")
  })

  it("names a pass whose money was given back", () => {
    expect(PASS_PAYMENT.refunded.label).toBe("Refunded")
  })

  it("has no tab for paused, which a pass cannot be", () => {
    expect(PASS_STATUS_TABS.map(({ value }) => value)).toEqual(["active", "pending", "ended"])
  })
})
