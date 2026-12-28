import { describe, expect, it } from "vitest"
import { invoiceTotals } from "./invoice-selection"

describe("invoiceTotals", () => {
  it("adds VAT, and takes discounts off", () => {
    const totals = invoiceTotals([
      { amountHt: 100, vat: 19 },
      { amountHt: 0.1, vat: 0.019 },
      { amountHt: -10, vat: -1.9 },
    ])
    expect(totals.total).toBe("107.219 TND")
    expect(totals.lines).toEqual([
      { label: "3 charges", amount: "90.1 TND" },
      { label: "VAT", amount: "17.119 TND" },
    ])
  })
  it("is zero with nothing ticked", () => {
    expect(invoiceTotals([]).total).toBe("0 TND")
  })
})
