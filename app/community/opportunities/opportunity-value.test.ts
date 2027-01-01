import { describe, expect, it } from "vitest"
import type { OpportunityDto } from "@/lib/service/HsService"
import { opportunityValue, valueTiles } from "./opportunity-meta"

const lines = (over: object) =>
  valueTiles(opportunityValue({ requestedExtras: [], ...over } as unknown as OpportunityDto)).map(({ label, price }) => [label, price])
const locker = { extraId: "1", name: "Locker", priceHt: 30, vatRate: 19 }

describe("valueTiles", () => {
  it("has only the total for a plan on its own, or for a value typed by hand", () => {
    expect(lines({ requestedPlanPriceHt: 200 })).toEqual([["In total", "238 TND TTC"]])
    expect(lines({ expectedValue: 500 })).toEqual([["In total", "595 TND TTC"]])
  })

  it("has nothing when there is no price yet", () => {
    expect(lines({})).toEqual([])
  })

  it("lists the plan, each extra and what was taken off, then the total", () => {
    expect(lines({ requestedPlanPriceHt: 200, requestedExtras: [locker], expectedValue: 180, publicOfferCode: "SUMMER26" })).toEqual([
      ["Plan", "238 TND TTC"],
      ["Locker", "35.7 TND TTC"],
      ["SUMMER26", "−59.5 TND TTC"],
      ["In total", "214.2 TND TTC"],
    ])
  })

  it("uses the VAT rate of the plan, and of each extra", () => {
    const taxed = { requestedPlan: { vatRate: 7 }, requestedPlanPriceHt: 200, requestedExtras: [locker] }
    expect(lines(taxed)).toEqual([["Plan", "214 TND TTC"], ["Locker", "35.7 TND TTC"], ["In total", "249.7 TND TTC"]])
  })

  it("keeps the extras asked for without a plan", () => {
    expect(lines({ requestedExtras: [locker] })).toEqual([["Locker", "35.7 TND TTC"], ["In total", "35.7 TND TTC"]])
  })
})
