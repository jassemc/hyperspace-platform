import { describe, expect, it } from "vitest"
import type { BookingDto } from "@/lib/service/HsService"
import { bookingValue } from "./booking-value"

const discount = { discountId: "d1", code: "TEN", percentOff: 10, amountOffHt: null }
// Not what a 10 % discount gives: the figures shown have to be the API's.
const value = { roomListHt: 120, discountHt: -30, roomHt: 90, extrasHt: 15, extrasTtc: 17.85, totalHt: 105 }
const booking = (over: Partial<BookingDto> = {}) =>
  bookingValue({ status: "confirmed", isFree: false, priceHt: 90, roomListHt: 120, discount, extras: [], value, ...over } as BookingDto)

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
