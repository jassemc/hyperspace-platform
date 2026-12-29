import { describe, expect, it } from "vitest"
import type { MembershipDiscountDto, MembershipDto } from "@/lib/service/HsService"
import { membershipValue } from "./membership-value"

const sold = (discount: Partial<MembershipDiscountDto>) =>
  membershipValue({
    planSnapshot: {
      plan: { priceHt: 200 },
      extras: [{ extraId: "locker", name: "Locker", priceHt: 20, vatRate: 7 }],
    },
    discount: { discountId: "d1", code: "TEN", percentOff: 10, amountOffHt: null, ...discount },
  } as unknown as MembershipDto)

describe("membershipValue", () => {
  it("takes a percentage off the plan alone", () => {
    expect(sold({ planFeeOnly: true })).toMatchObject({ planDiscountHt: -20, extrasDiscountHt: 0, totalHt: 200 })
  })
  it("keeps it on the extras too for a membership sold on those terms", () => {
    expect(sold({})).toMatchObject({ planDiscountHt: -20, extrasDiscountHt: -2, totalHt: 198 })
  })
})
