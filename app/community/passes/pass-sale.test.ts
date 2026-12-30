import { describe, expect, it } from "vitest"
import type { PlanDto } from "@/lib/service/HsService"
import { passCharges, passesOf, unfinishedText } from "./pass-sale"

const plan = (name: string, kind: string, priceHt: number, benefitType = "half_day", expiresAfterDays: number | null = 1) =>
  ({ name, kind, priceHt, benefits: [{ benefitType, expiresAfterDays }], category: { slug: "coworking" } }) as unknown as PlanDto

describe("selling a pass", () => {
  it("offers what is good for one day in the open space, the cheapest first", () => {
    const plans = [
      plan("Occasional", "one_off", 160, "half_day", 60),
      plan("Part time", "recurring", 120, "half_day", null),
      plan("Room hours", "one_off", 50, "room_hour"),
      plan("Event day", "one_off", 20),
      plan("Day pass", "one_off", 14),
    ]
    expect(passesOf(plans).map(({ name }) => name)).toEqual(["Day pass", "Event day"])
  })

  it("adds VAT to the millime, and leaves out what costs nothing", () => {
    expect(passCharges({ priceHt: 14, setupFee: 0, deposit: 0, vatRate: 19 })).toEqual([{ amountHt: 14, vat: 2.66 }])
    expect(passCharges({ priceHt: 0, setupFee: 0, deposit: 0, vatRate: 19 })).toEqual([])
  })

  it("says what is left to do by hand", () => {
    expect(unfinishedText({ step: "payment", reason: "It is already paid." })).toBe("The payment was not recorded. It is already paid.")
  })
})
