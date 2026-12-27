import { describe, expect, it } from "vitest"
import { startCosts } from "./plan-facts"

describe("startCosts", () => {
  it("has nothing for a plan without a deposit or a setup fee", () => {
    expect(startCosts({ vatRate: 19, deposit: 0, setupFee: 0 })).toEqual([])
  })

  it("has what is paid once at the start", () => {
    expect(startCosts({ vatRate: 19, deposit: 100, setupFee: 50 })).toEqual([
      { id: "deposit", label: "Deposit", price: "100 TND HT", note: "119 TND TTC" },
      { id: "setup", label: "Setup fee", price: "50 TND HT", note: "59.5 TND TTC" },
    ])
  })
})
