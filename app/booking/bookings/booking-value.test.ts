import { describe, expect, it } from "vitest"
import type { BookingDto } from "@/lib/service/HsService"
import { askedCode, bookingValue, discountName, usedDiscount } from "./booking-value"

const discount = { discountId: "d1", code: "TEN", percentOff: 10, amountOffHt: null }
// Not what a 10% discount gives: the figures shown have to be the API's.
const value = { roomListHt: 120, discountHt: -30, roomHt: 90, extrasHt: 15, extrasTtc: 17.85, totalHt: 105 }
const booking = (over: Partial<BookingDto> = {}) =>
  bookingValue({ status: "confirmed", isFree: false, priceHt: 90, roomListHt: 120, discount, extras: [], value, ...over } as BookingDto)

const applied = (source: "code" | "membership" | "plan", code = "MEMBER10") => ({ discountId: "d2", code, source, voucherCode: null, amountHt: -30 })
const ofVoucher = { discountId: "d3", code: "2FREEHOURS", source: "voucher" as const, voucherCode: "K7PM-4XQ2", amountHt: -40 }

describe("discountName", () => {
  it("says where the discount comes from", () => {
    expect(discountName(applied("code"))).toBe("MEMBER10")
    expect(discountName(applied("membership"))).toBe("MEMBER10, from their membership")
    expect(discountName(applied("plan"))).toBe("MEMBER10, from their plan")
  })

  it("names the voucher it comes from", () => {
    expect(discountName(ofVoucher)).toBe("2FREEHOURS, from voucher K7PM-4XQ2")
  })

  it("names the smaller one staff chose", () => {
    expect(discountName(applied("membership"), "LOYAL5")).toBe("MEMBER10, from their membership, larger than LOYAL5")
    expect(discountName(applied("plan"), "LOYAL5")).toBe("MEMBER10, from their plan, larger than LOYAL5")
  })

  it("does not compare a discount with itself", () => {
    expect(discountName(applied("code"), "MEMBER10")).toBe("MEMBER10")
    expect(discountName(applied("membership"), "MEMBER10")).toBe("MEMBER10, from their membership")
  })
})

describe("usedDiscount", () => {
  const used = (over: Partial<BookingDto>) => usedDiscount({ discount: null, appliedDiscount: null, ...over } as BookingDto)

  it("is the one the price was made with, not the one staff chose", () => {
    expect(used({ discount, appliedDiscount: applied("membership") })).toEqual({
      name: "MEMBER10, from their membership, larger than TEN",
      percentOff: null,
    })
    expect(used({ appliedDiscount: applied("plan") })?.name).toBe("MEMBER10, from their plan")
  })

  it("keeps the percentage of the one staff chose", () => {
    expect(used({ discount, appliedDiscount: applied("code", "TEN") })).toEqual({ name: "TEN", percentOff: 10 })
  })

  it("is the stored one on an older booking or a waiting request", () => {
    expect(used({ discount })).toEqual({ name: "TEN", percentOff: 10 })
    expect(used({ discount, appliedDiscount: undefined })).toEqual({ name: "TEN", percentOff: 10 })
    expect(used({})).toBeNull()
  })
})

describe("askedCode", () => {
  const asked = (over: Partial<BookingDto>) =>
    askedCode({ requestedDiscountCode: "TEN", discount: null, appliedDiscount: null, isFree: false, status: "confirmed", ...over } as BookingDto)

  it("says what became of the code the customer typed", () => {
    expect(asked({ status: "pending" })).toEqual({ code: "TEN", state: "Not decided yet" })
    expect(asked({ appliedDiscount: applied("membership") })).toEqual({ code: "TEN", state: "Not used" })
  })

  it("is silent when the price names it already", () => {
    expect(asked({ discount, appliedDiscount: applied("membership") })).toBeNull()
    expect(asked({ appliedDiscount: applied("membership", "TEN") })).toBeNull()
    expect(asked({ requestedDiscountCode: null })).toBeNull()
    expect(asked({ requestedDiscountCode: "K7PM4XQ2", appliedDiscount: ofVoucher })).toBeNull()
    expect(asked({ isFree: true })).toBeNull()
  })
})

describe("bookingValue", () => {
  it("shows the figures the API gives and adds up none itself", () => {
    expect(booking()).toMatchObject(value)
  })

  it("says the discount waits for the confirmation of a request", () => {
    expect(booking({ status: "pending" }).discountPending).toBe(true)
    expect(booking().discountPending).toBe(false)
    expect(booking({ status: "pending", discount: null }).discountPending).toBe(false)
  })

  it("knows a room paid with credits from a free one", () => {
    expect(booking({ priceHt: null }).creditCovered).toBe(true)
    expect(booking({ priceHt: null, isFree: true }).creditCovered).toBe(false)
  })
})
