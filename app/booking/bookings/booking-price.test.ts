import { describe, expect, it } from "vitest"
import type { BookingDto } from "@/lib/service/HsService"
import { bookingPrice } from "./booking-price"

const booking = (over: Partial<BookingDto>) =>
  ({ status: "confirmed", isFree: false, priceHt: 120, roomListHt: 120, extras: [], ...over }) as BookingDto

describe("bookingPrice", () => {
  it("is the total, with nothing to explain for a plain room", () => {
    expect(bookingPrice(booking({}))).toEqual({ price: "120 TND", estimate: false, lines: [] })
  })

  it("says why a booking is free", () => {
    expect(bookingPrice(booking({ isFree: true, freeReason: "partner" as BookingDto["freeReason"] })).price).toBe("Free")
    expect(bookingPrice(booking({ isFree: true, freeReason: null })).lines).toEqual([])
  })

  it("does not show a price of zero for a room covered by credits", () => {
    expect(bookingPrice(booking({ priceHt: null, roomListHt: null }))).toEqual({
      price: "Paid with credits",
      estimate: false,
      lines: [],
    })
  })

  it("marks a waiting booking's discounted total as an estimate", () => {
    const discount = { code: "TEN", percentOff: 10, amountOffHt: null } as BookingDto["discount"]
    expect(bookingPrice(booking({ status: "pending", discount }))).toMatchObject({ price: "108 TND", estimate: true })
  })

  const catering = { extraId: "1", name: "Catering", priceHt: 15, vatRate: 19, totalTtc: 17.85 }

  it("lists each part once when there is more than the room", () => {
    const discount = { code: "TEN", percentOff: 10, amountOffHt: null } as BookingDto["discount"]
    const price = bookingPrice(booking({ priceHt: 108, roomListHt: 120, discount, extras: [catering] }))
    expect(price).toEqual({ price: "123 TND", estimate: false, lines: ["Room 120 TND", "TEN (10 %) −12 TND", "Catering 15 TND"] })
  })

  it("keeps the extras of a room on credits, and of a free booking without a price", () => {
    expect(bookingPrice(booking({ priceHt: null, roomListHt: null, extras: [catering] }))).toMatchObject({
      price: "15 TND",
      lines: ["Room paid with credits", "Catering 15 TND"],
    })
    expect(bookingPrice(booking({ isFree: true, freeReason: "staff", extras: [catering] })).lines).toEqual(["Staff use", "With Catering"])
  })
})
