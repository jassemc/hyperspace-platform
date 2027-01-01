import { describe, expect, it } from "vitest"
import { startCosts } from "./plan-facts"

describe("startCosts", () => {
  it("has nothing for a plan without a deposit or a setup fee", () => {
    expect(startCosts({ vatRate: 19, deposit: 0, setupFee: 0 })).toEqual([])
  })

  it("has what is paid once at the start", () => {
    expect(startCosts({ vatRate: 19, deposit: 100, setupFee: 50 })).toEqual([
      { id: "deposit", label: "Deposit", price: "119 TND TTC", note: "100 TND HT" },
      { id: "setup", label: "Setup fee", price: "59.5 TND TTC", note: "50 TND HT" },
    ])
  })
})
