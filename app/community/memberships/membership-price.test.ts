import { describe, expect, it } from "vitest"
import type { DiscountDto, ExtraDto, PlanDto } from "@/lib/service/HsService"
import { firstBill, membershipPrice } from "./membership-price"

const plan = { kind: "recurring", cycleMonths: 1, priceHt: 200, vatRate: 19, deposit: 100, setupFee: 0 } as PlanDto
const locker = { id: "locker", name: "Locker", priceHt: 20, vatRate: 7, deposit: 30 } as ExtraDto

describe("membershipPrice", () => {
  it("adds VAT, and keeps the deposit apart from what is paid every time", () => {
    const price = membershipPrice(plan, { extras: [] })
    expect(price.total).toBe("238 TND")
    expect(price.once).toEqual([{ label: "Deposit", amount: "119 TND TTC" }])
    expect(price.first).toBe("357 TND")
    expect(price.firstTotal).toBe(357)
  })
  it("uses the VAT rate of each extra, and adds its deposit", () => {
    const price = membershipPrice(plan, { extras: [locker] })
    expect(price.total).toBe("259.4 TND")
    expect(price.once[0].amount).toBe("151.1 TND TTC")
  })
  it("takes the discount off the plan before VAT, never off an extra", () => {
    const discount = { code: "TEN", percentOff: 10 } as DiscountDto
    const price = membershipPrice(plan, { extras: [locker], discount })
    expect(price.lines).toContainEqual({ label: "Discount TEN", amount: "-20 TND" })
    expect(price.total).toBe("235.6 TND")
  })
  it("never lets an amount off take more than the plan costs", () => {
    const discount = { code: "BIG", amountOffHt: 500 } as DiscountDto
    expect(membershipPrice(plan, { extras: [], discount }).total).toBe("0 TND")
  })
  it("takes an agreed price and a waived deposit, zero included", () => {
    const price = membershipPrice(plan, { extras: [], priceHt: 0, deposit: 0 })
    expect(price.total).toBe("0 TND")
    expect(price.once).toEqual([])
  })
})

describe("firstBill", () => {
  const price = membershipPrice(plan, { extras: [] })

  it("adds the timbre to an invoice only", () => {
    expect(firstBill(price, { document: "invoice", paidBy: "cash", stampDuty: 1 })).toEqual({
      lines: [{ label: "First time", amount: "357 TND" }, { label: "Timbre fiscal", amount: "1 TND" }],
      totalLabel: "To pay now",
      total: "358 TND",
    })
    expect(firstBill(price, { document: "ticket", paidBy: "cash", stampDuty: 1 })).toEqual({
      lines: [{ label: "First time", amount: "357 TND" }],
      totalLabel: "To pay now",
      total: "357 TND",
    })
  })
  it("does not say now for an invoice that stays open", () => {
    expect(firstBill(price, { document: "invoice", paidBy: "", stampDuty: 1 }).totalLabel).toBe("To pay")
  })
  it("has no timbre when there is nothing to pay", () => {
    const free = membershipPrice(plan, { extras: [], priceHt: 0, deposit: 0 })
    expect(firstBill(free, { document: "invoice", paidBy: "", stampDuty: 1 }).total).toBe("0 TND")
  })
})
