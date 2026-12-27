import { describe, expect, it } from "vitest"
import type { OpportunityDto } from "@/lib/service/HsService"
import { opportunityValue, valueLines } from "./opportunity-meta"

const lines = (over: object) => valueLines(opportunityValue({ requestedExtras: [], ...over } as unknown as OpportunityDto))
const locker = { extraId: "1", name: "Locker", priceHt: 30, vatRate: 19 }

describe("valueLines", () => {
  it("has nothing to add to a plan on its own, or to a value typed by hand", () => {
    expect(lines({ requestedPlanPriceHt: 200 })).toEqual([])
    expect(lines({ expectedValue: 500 })).toEqual([])
  })

  it("lists the plan, each extra and what was taken off", () => {
    expect(lines({ requestedPlanPriceHt: 200, requestedExtras: [locker], expectedValue: 180, publicOfferCode: "SUMMER26" })).toEqual([
      "Plan 200 TND",
      "Locker 30 TND",
      "SUMMER26 −50 TND",
    ])
  })

  it("keeps the extras asked for without a plan", () => {
    expect(lines({ requestedExtras: [locker] })).toEqual(["Locker 30 TND"])
  })
})
