import { describe, expect, it } from "vitest"
import { halfDaysUsed, passPayment, PASS_STATUS_TABS } from "./pass-words"

describe("a day pass in words", () => {
  it("says how many half-days are used", () => {
    expect(halfDaysUsed({ halfDays: 2, halfDaysUsed: 1, payment: "paid", free: false })).toBe("1 of 2 used")
  })

  it("names a pass whose money was given back", () => {
    expect(passPayment({ payment: "refunded", free: false }).label).toBe("Refunded")
  })

  it("is free when there was nothing to pay, not waiting for an invoice", () => {
    expect(passPayment({ payment: "not_invoiced", free: true })).toEqual({ label: "Free", tone: "good" })
    expect(passPayment({ payment: "not_invoiced", free: false })).toEqual({ label: "Not invoiced", tone: "waiting" })
  })

  it("has no tab for paused, which a pass cannot be", () => {
    expect(PASS_STATUS_TABS.map(({ value }) => value)).toEqual(["active", "pending", "ended"])
  })
})
