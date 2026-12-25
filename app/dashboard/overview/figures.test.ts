import { describe, expect, it } from "vitest"
import { expiringBefore, outstandingOf } from "./figures"

describe("outstandingOf", () => {
  it("subtracts payments and credit notes", () => {
    expect(
      outstandingOf([
        { totalTtc: 1000, paid: 400 },
        { totalTtc: -100, paid: 0 },
      ]),
    ).toBe(500)
  })

  it("does not leak floating point noise", () => {
    expect(outstandingOf([{ totalTtc: 0.1, paid: 0 }, { totalTtc: 0.2, paid: 0 }])).toBe(0.3)
  })

  it("is zero with no invoices", () => {
    expect(outstandingOf([])).toBe(0)
  })
})

describe("expiringBefore", () => {
  it("adds 30 days to the location's own date", () => {
    // 23:30 UTC on the 25th is already the 26th in Tunis (UTC+1).
    const now = new Date("2026-12-25T23:30:00Z")
    expect(expiringBefore("Africa/Tunis", now)).toBe("2027-01-25")
    expect(expiringBefore("UTC", now)).toBe("2027-01-24")
  })
})
