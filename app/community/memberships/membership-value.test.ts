import { describe, expect, it } from "vitest"
import type { MembershipDto } from "@/lib/service/HsService"
import { membershipValue, valueBreakdown } from "./membership-value"

const locker = { extraId: "locker", name: "Locker", priceHt: 20, vatRate: 7 }
const discount = { discountId: "d1", code: "TEN", percentOff: 10, amountOffHt: null }
// Not what the snapshot would add up to: the figures shown have to be the API's.
const cycle = { planListHt: 200, planDiscountHt: -35, planHt: 165, extrasHt: 20, extrasDiscountHt: 0, discountHt: -35, totalHt: 185 }

const sold = (over: Partial<MembershipDto> = {}) =>
  membershipValue({ planSnapshot: { plan: { priceHt: 200 }, extras: [locker] }, discount, cycle, ...over } as unknown as MembershipDto)

describe("membershipValue", () => {
  it("shows the figures the API gives and adds up none itself", () => {
    expect(sold()).toMatchObject({ planListHt: 200, planDiscountHt: -35, planHt: 165, discountHt: -35, extrasHt: 20, totalHt: 185 })
  })

  it("keeps the extras and the discount of the membership beside them", () => {
    expect(sold()).toMatchObject({ extras: [locker], discount })
    expect(sold({ discount: null }).discount).toBeNull()
  })
})

describe("valueBreakdown", () => {
  it("says what the total is made of", () => {
    expect(valueBreakdown(sold())).toBe("200 TND plan + 1 extra (20 TND) − 35 TND (TEN)")
  })

  it("has nothing to explain for a plan alone", () => {
    const plain = { ...cycle, planDiscountHt: 0, planHt: 200, extrasHt: 0, discountHt: 0, totalHt: 200 }
    expect(valueBreakdown(sold({ discount: null, cycle: plain, planSnapshot: { plan: { priceHt: 200 }, extras: [] } }))).toBeNull()
  })
})
