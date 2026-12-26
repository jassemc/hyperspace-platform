import { describe, expect, it } from "vitest"
import type { BookingDto } from "@/lib/service/HsService"
import { bookingPrice } from "./booking-price"

const booking = (over: Partial<BookingDto>) =>
  ({ status: "confirmed", isFree: false, priceHt: 120, roomListHt: 120, extras: [], ...over }) as BookingDto

describe("bookingPrice", () => {
  it("is the total, with nothing to explain for a plain room", () => {
    expect(bookingPrice(booking({}))).toEqual({ price: "120 TND", estimate: false, note: null })
  })

  it("says why a booking is free", () => {
    expect(bookingPrice(booking({ isFree: true, freeReason: "partner" as BookingDto["freeReason"] })).price).toBe("Free")
    expect(bookingPrice(booking({ isFree: true, freeReason: null })).note).toBeNull()
  })

  it("does not show a price of zero for a room covered by credits", () => {
    expect(bookingPrice(booking({ priceHt: null, roomListHt: null }))).toEqual({
      price: "Paid with credits",
      estimate: false,
      note: null,
    })
  })

  it("marks a waiting booking's discounted total as an estimate", () => {
    const discount = { code: "TEN", percentOff: 10, amountOffHt: null } as BookingDto["discount"]
    expect(bookingPrice(booking({ status: "pending", discount }))).toMatchObject({ price: "108 TND", estimate: true })
  })
})
