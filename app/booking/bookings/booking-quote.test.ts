import { describe, expect, it } from "vitest"
import type { BookingQuoteDto } from "@/lib/service/HsService"
import { missingParts, quoteSummary } from "./booking-quote"

const quote = (over: Partial<BookingQuoteDto> = {}) =>
  ({
    bookingMode: "hourly",
    units: 2,
    creditsCovered: 0,
    chargedUnits: 2,
    priceHt: 40,
    roomListHt: 40,
    discount: null,
    extras: [],
    grandTotalHt: 40,
    grandTotalTtc: 47.6,
    ...over,
  }) as BookingQuoteDto

describe("quoteSummary", () => {
  it("shows the room, the VAT and what is to pay", () => {
    expect(quoteSummary(quote(), false)).toEqual({
      lines: [
        { label: "Room", amount: "40 TND" },
        { label: "VAT", amount: "7.6 TND" },
      ],
      total: "47.6 TND",
      note: null,
    })
  })

  it("names the discount and every extra", () => {
    const { lines } = quoteSummary(
      quote({
        priceHt: 30,
        discount: { discountId: "d", code: "WELCOME", source: "code", voucherCode: null, amountHt: -10 },
        extras: [{ extraId: "e", name: "Coffee", priceHt: 5, vatRate: 19, totalTtc: 5.95 }],
        grandTotalHt: 35,
        grandTotalTtc: 41.65,
      }),
      false,
    )
    expect(lines).toEqual([
      { label: "Room", amount: "40 TND" },
      { label: "Discount WELCOME", amount: "-10 TND" },
      { label: "Coffee", amount: "5 TND" },
      { label: "VAT", amount: "6.65 TND" },
    ])
  })

  it("says which discount won, and over which one", () => {
    const own = quote({ discount: { discountId: "d", code: "MEMBER10", source: "membership", voucherCode: null, amountHt: -10 } })
    expect(quoteSummary(own, false).lines[1]).toEqual({ label: "Discount MEMBER10, from their membership", amount: "-10 TND" })
    expect(quoteSummary(own, false, "LOYAL5").lines[1].label).toBe("Discount MEMBER10, from their membership, larger than LOYAL5")
  })

  it("says when credits pay for the whole room", () => {
    expect(
      quoteSummary(
        quote({ creditsCovered: 2, chargedUnits: 0, priceHt: null, roomListHt: null, grandTotalHt: 0, grandTotalTtc: 0 }),
        false,
      ),
    ).toEqual({ lines: [{ label: "Room", amount: "2 hours of credit" }], total: "0 TND", note: "Paid with credits." })
  })

  it("shows credits and money apart when credits cover a part", () => {
    expect(quoteSummary(quote({ creditsCovered: 1, chargedUnits: 1, priceHt: 20, roomListHt: 20 }), false).lines.slice(0, 2)).toEqual([
      { label: "Room", amount: "1 hour of credit" },
      { label: "Rest of the room", amount: "20 TND" },
    ])
  })

  it("charges nothing for a free booking and says what it would have cost", () => {
    expect(quoteSummary(quote(), true)).toEqual({ lines: [], total: "Free", note: "Normally 47.6 TND TTC." })
  })

  it("does not claim a normal price when credits would have covered it", () => {
    expect(quoteSummary(quote({ priceHt: null, grandTotalHt: 0, grandTotalTtc: 0 }), true).note).toBeNull()
  })
})

describe("missingParts", () => {
  it("names what is left, in the order of the form", () => {
    expect(missingParts({ room: false, customer: false, time: false })).toBe("Choose a room, a customer and a time.")
    expect(missingParts({ room: true, customer: false, time: false })).toBe("Choose a customer and a time.")
    expect(missingParts({ room: true, customer: true, time: false })).toBe("Choose a time.")
    expect(missingParts({ room: true, customer: true, time: true })).toBeNull()
  })
})
