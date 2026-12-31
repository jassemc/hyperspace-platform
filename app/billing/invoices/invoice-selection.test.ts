import { describe, expect, it } from "vitest"
import { invoiceTotals } from "./invoice-selection"

describe("invoiceTotals", () => {
  it("adds VAT, and takes discounts off", () => {
    const totals = invoiceTotals([
      { amountHt: 100, vat: 19 },
      { amountHt: 0.1, vat: 0.019 },
      { amountHt: -10, vat: -1.9 },
    ], 0)
    expect(totals.total).toBe("107.219 TND")
    expect(totals.lines).toEqual([
      { label: "3 charges", amount: "90.1 TND" },
      { label: "VAT", amount: "17.119 TND" },
    ])
  })
  it("adds the timbre, as the invoice will", () => {
    const totals = invoiceTotals([{ amountHt: 1000, vat: 190 }], 1)
    expect(totals.total).toBe("1,191 TND")
    expect(totals.lines).toContainEqual({ label: "Timbre fiscal", amount: "1 TND" })
  })
  it("has no timbre line for a ticket, which passes 0", () => {
    const totals = invoiceTotals([{ amountHt: 100, vat: 19 }], 0)
    expect(totals.lines.map(({ label }) => label)).toEqual(["1 charge", "VAT"])
    expect(totals.total).toBe("119 TND")
  })

  it("leaves the timbre off when there is nothing to pay", () => {
    const totals = invoiceTotals([{ amountHt: 10, vat: 1.9 }, { amountHt: -10, vat: -1.9 }], 1)
    expect(totals.total).toBe("0 TND")
    expect(totals.lines).toHaveLength(2)
  })
  it("leaves the timbre off a credit note", () => {
    expect(invoiceTotals([{ amountHt: -10, vat: -1.9 }], 1).total).toBe("-11.9 TND")
  })
  it("is zero with nothing ticked", () => {
    expect(invoiceTotals([], 1).total).toBe("0 TND")
  })
})
