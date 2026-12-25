import { describe, expect, it } from "vitest"
import { outstandingOf } from "./outstanding"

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
