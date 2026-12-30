import { describe, expect, it } from "vitest"
import type { PlanDto } from "@/lib/service/HsService"
import { passCharges, passesOf, unfinishedText } from "./pass-sale"

const plan = (name: string, kind: string, priceHt: number, benefitType = "half_day") =>
  ({ name, kind, priceHt, benefits: [{ benefitType }], category: { slug: "coworking" } }) as unknown as PlanDto

describe("selling a pass", () => {
  it("offers what is sold once for the open space, the cheapest first", () => {
    const plans = [
      plan("Occasional", "one_off", 160),
      plan("Part time", "recurring", 120),
      plan("Room hours", "one_off", 50, "room_hour"),
      plan("Day pass", "one_off", 14),
    ]
    expect(passesOf(plans).map(({ name }) => name)).toEqual(["Day pass", "Occasional"])
  })

  it("adds VAT to the millime, and leaves out what costs nothing", () => {
    expect(passCharges({ priceHt: 14, setupFee: 0, deposit: 0, vatRate: 19 })).toEqual([{ amountHt: 14, vat: 2.66 }])
    expect(passCharges({ priceHt: 0, setupFee: 0, deposit: 0, vatRate: 19 })).toEqual([])
  })

  it("says what is left to do by hand", () => {
    expect(unfinishedText({ step: "payment", reason: "It is already paid." })).toBe("The payment was not recorded. It is already paid.")
  })
})
