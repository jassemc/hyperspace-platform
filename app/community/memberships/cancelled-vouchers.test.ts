import { describe, expect, it } from "vitest"
import type { MembershipDto } from "@/lib/service/HsService"
import { cancelledVouchers } from "./cancelled-vouchers"

const today = "2027-01-10"
const by = (voucherCode: string | null) => ({ code: "FREEWEEK", voucherCode })
const membership = (over: object = {}) => ({ startsAt: "2027-02-01", discounts: [], runningBillDiscounts: [], plannedChange: null, ...over }) as unknown as MembershipDto
const said = (over?: object) => cancelledVouchers(membership(over), today)

const A = by("K7PM-4XQ2")
const B = by("AB2C-9XYZ")
const NO_DOCUMENT = "can then be used again, unless an invoice or receipt was already made for"

describe("the vouchers of a membership that is cancelled", () => {
  it("open again before the first day, also when a bill used them", () => {
    expect(said({ discounts: [A] })).toBe(`Voucher K7PM-4XQ2 ${NO_DOCUMENT} it, or its last day is over.`)
    // Used up by the first bill, so it is not among the discounts any more.
    expect(said({ discounts: [A], runningBillDiscounts: [B] })).toBe(`Vouchers K7PM-4XQ2 and AB2C-9XYZ ${NO_DOCUMENT} them, or their last day is over.`)
  })

  it("are named for a plan sold once too, whose only bill used them", () => {
    expect(said({ discounts: [A], runningBillDiscounts: undefined, planSnapshot: { plan: { kind: "one_off" } } })).toContain("Voucher K7PM-4XQ2 can then be used again, unless an invoice")
  })

  it("are not named from a list, which leaves out those the first bill used up", () => {
    expect(said({ discounts: [A], runningBillDiscounts: undefined })).toBe(`Any voucher used for it ${NO_DOCUMENT} it, or its last day is over.`)
  })

  it("open again from the first day on only when no bill used them", () => {
    const begun = { startsAt: today, discounts: [A], runningBillDiscounts: [B] }
    expect(said(begun)).toBe("Voucher K7PM-4XQ2 can then be used again, if no bill used it yet and its last day is not over.")
    expect(said({ ...begun, discounts: [by(null)] })).toBeNull()
  })

  it("always open again when they wait with a planned change", () => {
    const plannedChange = { addedDiscounts: [B] }
    const planned = "Voucher AB2C-9XYZ can then be used again, unless its last day is over."
    expect(said({ startsAt: "2026-12-01", plannedChange })).toBe(planned)
    expect(said({ startsAt: "2026-12-01", discounts: [A], plannedChange })).toBe(
      `Voucher K7PM-4XQ2 can then be used again, if no bill used it yet and its last day is not over. ${planned}`,
    )
  })

  it("have nothing to say where there is none", () => {
    expect(said()).toBeNull()
    expect(said({ discounts: [by(null)] })).toBeNull()
  })
})
