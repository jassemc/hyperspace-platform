import { describe, expect, it } from "vitest"
import type { BookingDto, ResourceDto } from "@/lib/service/HsService"
import { bookedExtras, bookingPrice } from "./booking-price"

/** The figures the API sends with a booking; the page shows them as they are. */
const cost = (over: Partial<BookingDto["value"]> = {}): BookingDto["value"] => ({
  roomListHt: 120,
  roomListTtc: 142.8,
  discountHt: 0,
  discountTtc: 0,
  roomHt: 120,
  roomTtc: 142.8,
  extrasHt: 0,
  extrasTtc: 0,
  totalHt: 120,
  totalTtc: 142.8,
  ...over,
})
const booking = (over: Partial<BookingDto>) =>
  ({ status: "confirmed", isFree: false, priceHt: 120, roomListHt: 120, extras: [], value: cost(), ...over }) as BookingDto

describe("bookingPrice", () => {
  it("is the total, with nothing to explain for a plain room", () => {
    expect(bookingPrice(booking({}))).toEqual({ price: "142.8 TND TTC", ht: "120 TND HT", estimate: false, lines: [] })
  })

  it("says why a booking is free", () => {
    expect(bookingPrice(booking({ isFree: true, freeReason: "partner" as BookingDto["freeReason"] })).price).toBe("Free")
    expect(bookingPrice(booking({ isFree: true, freeReason: null })).lines).toEqual([])
  })

  it("does not show a price of zero for a room covered by credits", () => {
    expect(bookingPrice(booking({ priceHt: null, roomListHt: null }))).toEqual({
      price: "Paid with credits",
      ht: null,
      estimate: false,
      lines: [],
    })
  })

  it("marks a waiting booking's discounted total as an estimate", () => {
    const discount = { code: "TEN", percentOff: 10, amountOffHt: null } as BookingDto["discount"]
    expect(bookingPrice(booking({ status: "pending", discount, value: cost({ discountHt: -12, discountTtc: -14.28, roomHt: 108, totalHt: 108, totalTtc: 128.52 }) }))).toMatchObject({ price: "128.52 TND TTC", estimate: true })
  })

  const catering = { extraId: "1", name: "Catering", priceHt: 15, vatRate: 19, totalTtc: 17.85 }

  it("says what the room costs without its extras, which have their own list", () => {
    const discount = { code: "TEN", percentOff: 10, amountOffHt: null } as BookingDto["discount"]
    const price = bookingPrice(booking({ priceHt: 108, roomListHt: 120, discount, extras: [catering], value: cost({ discountHt: -12, discountTtc: -14.28, roomHt: 108, extrasHt: 15, extrasTtc: 17.85, totalHt: 123, totalTtc: 146.37 }) }))
    expect(price).toEqual({ price: "146.37 TND TTC", ht: "123 TND HT", estimate: false, lines: ["Room 142.8 TND TTC", "TEN (10%): −14.28 TND TTC"] })
  })

  it("names a discount of the membership that staff did not choose", () => {
    const appliedDiscount = { discountId: "d", code: "MEMBER10", source: "membership" as const, voucherCode: null, amountHt: -12 }
    expect(bookingPrice(booking({ discount: null, appliedDiscount, value: cost({ discountHt: -12, discountTtc: -14.28, roomHt: 108, totalHt: 108, totalTtc: 128.52 }) })).lines).toEqual([
      "Room 142.8 TND TTC",
      "MEMBER10, from their membership: −14.28 TND TTC",
    ])
  })

  it("charges the extras of a room on credits, and not those of a free booking", () => {
    expect(bookingPrice(booking({ priceHt: null, roomListHt: null, extras: [catering], value: cost({ roomListHt: null, roomHt: null, extrasHt: 15, extrasTtc: 17.85, totalHt: 15, totalTtc: 17.85 }) }))).toMatchObject({
      price: "17.85 TND TTC",
      ht: "15 TND HT",
      lines: ["Room paid with credits"],
    })
    expect(bookingPrice(booking({ isFree: true, freeReason: "staff", extras: [catering] })).lines).toEqual(["Staff use"])
  })
})

describe("bookedExtras", () => {
  const catering = { extraId: "1", name: "Catering", priceHt: 15, vatRate: 19, totalTtc: 17.85 }
  const room = {
    rates: [{ extras: [] }, { extras: [{ id: "1", name: "New name", priceHt: 20, amenityIcon: "coffee" }] }],
  } as unknown as ResourceDto

  it("keeps the booked name and price, with the icon the room has for it", () => {
    expect(bookedExtras(booking({ extras: [catering] }), room)).toEqual([
      { id: "1", name: "Catering", icon: "coffee", price: "17.85 TND TTC" },
    ])
  })

  it("has no icon when the room does not offer it any more or is not loaded", () => {
    expect(bookedExtras(booking({ extras: [catering] }), { rates: [] } as unknown as ResourceDto)[0].icon).toBeNull()
    expect(bookedExtras(booking({ extras: [catering] }), null)[0].icon).toBeNull()
  })

  it("has no price in a free booking, and is empty without extras", () => {
    expect(bookedExtras(booking({ isFree: true, extras: [catering] }), room)[0].price).toBeNull()
    expect(bookedExtras(booking({ extras: undefined }), room)).toEqual([])
  })
})
