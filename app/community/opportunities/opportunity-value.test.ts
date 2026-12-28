import { describe, expect, it } from "vitest"
import type { OpportunityDto } from "@/lib/service/HsService"
import { opportunityValue, valueTiles } from "./opportunity-meta"

const lines = (over: object) =>
  valueTiles(opportunityValue({ requestedExtras: [], ...over } as unknown as OpportunityDto)).map(({ label, price }) => [label, price])
const locker = { extraId: "1", name: "Locker", priceHt: 30, vatRate: 19 }

describe("valueTiles", () => {
  it("has only the total for a plan on its own, or for a value typed by hand", () => {
    expect(lines({ requestedPlanPriceHt: 200 })).toEqual([["In total", "200 TND HT"]])
    expect(lines({ expectedValue: 500 })).toEqual([["In total", "500 TND HT"]])
  })

  it("has nothing when there is no price yet", () => {
    expect(lines({})).toEqual([])
  })

  it("lists the plan, each extra and what was taken off, then the total", () => {
    expect(lines({ requestedPlanPriceHt: 200, requestedExtras: [locker], expectedValue: 180, publicOfferCode: "SUMMER26" })).toEqual([
      ["Plan", "200 TND HT"],
      ["Locker", "30 TND HT"],
      ["SUMMER26", "−50 TND HT"],
      ["In total", "180 TND HT"],
    ])
  })

  it("keeps the extras asked for without a plan", () => {
    expect(lines({ requestedExtras: [locker] })).toEqual([["Locker", "30 TND HT"], ["In total", "30 TND HT"]])
  })
})
