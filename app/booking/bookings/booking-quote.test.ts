import { describe, expect, it } from "vitest"
import type { BookingQuoteDto } from "@/lib/service/HsService"
import { missingParts, quoteSummary, unusedVoucher } from "./booking-quote"

const quote = (over: Partial<BookingQuoteDto> = {}) =>
  ({
    bookingMode: "hourly",
    units: 2,
    creditsCovered: 0,
    chargedUnits: 2,
    vatRate: 19,
    priceHt: 40,
    roomListHt: 40,
    discount: null,
    extras: [],
    grandTotalHt: 40,
    grandTotalTtc: 47.6,
    ...over,
  }) as BookingQuoteDto

describe("quoteSummary", () => {
  it("shows the room and what is to pay with VAT, and the total without it", () => {
    expect(quoteSummary(quote(), false)).toEqual({
      lines: [
        { label: "Room", amount: "47.6 TND" },
      ],
      total: "47.6 TND TTC",
      ht: "40 TND HT",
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
      { label: "Room", amount: "47.6 TND" },
      { label: "Discount WELCOME", amount: "-11.9 TND" },
      { label: "Coffee", amount: "5.95 TND" },
    ])
  })

  it("says which discount won, and over which one", () => {
    const own = quote({ discount: { discountId: "d", code: "MEMBER10", source: "membership", voucherCode: null, amountHt: -10 } })
    expect(quoteSummary(own, false).lines[1]).toEqual({ label: "Discount MEMBER10, from their membership", amount: "-11.9 TND" })
    expect(quoteSummary(own, false, "LOYAL5").lines[1].label).toBe("Discount MEMBER10, from their membership, larger than LOYAL5")
  })

  it("names the voucher that is used", () => {
    const used = quote({ voucherApplies: true, discount: { discountId: "d", code: "2FREEHOURS", source: "voucher", voucherCode: "K7PM-4XQ2", amountHt: -40 } })
    expect(quoteSummary(used, false).lines[1].label).toBe("Discount 2FREEHOURS, from voucher K7PM-4XQ2")
    expect(quoteSummary(used, false).note).toBeNull()
  })

  it("says that the voucher stays open when their own discount is larger", () => {
    const own = quote({ voucherApplies: false, discount: { discountId: "d", code: "MEMBER50", source: "membership", voucherCode: null, amountHt: -20 } })
    expect(quoteSummary(own, false).note).toBe("Their own discount is larger, so the voucher stays open.")
  })

  it("says that a free booking does not need the voucher", () => {
    expect(quoteSummary(quote({ voucherApplies: true }), true).note).toBe("Normally 47.6 TND TTC. A free booking does not use the voucher.")
  })

  it("says when credits pay for the whole room", () => {
    expect(
      quoteSummary(
        quote({ creditsCovered: 2, chargedUnits: 0, priceHt: null, roomListHt: null, grandTotalHt: 0, grandTotalTtc: 0 }),
        false,
      ),
    ).toEqual({ lines: [{ label: "Room", amount: "2 hours of credit" }], total: "0 TND TTC", ht: "0 TND HT", note: "Paid with credits." })
  })

  it("shows credits and money apart when credits cover a part", () => {
    expect(quoteSummary(quote({ creditsCovered: 1, chargedUnits: 1, priceHt: 20, roomListHt: 20 }), false).lines.slice(0, 2)).toEqual([
      { label: "Room", amount: "1 hour of credit" },
      { label: "Rest of the room", amount: "23.8 TND" },
    ])
  })

  it("charges nothing for a free booking and says what it would have cost", () => {
    expect(quoteSummary(quote(), true)).toEqual({ lines: [], total: "Free", note: "Normally 47.6 TND TTC." })
  })

  it("does not claim a normal price when credits would have covered it", () => {
    expect(quoteSummary(quote({ priceHt: null, grandTotalHt: 0, grandTotalTtc: 0 }), true).note).toBeNull()
  })
})

describe("unusedVoucher", () => {
  const saved = (over: object) => ({ voucherCode: null, appliedDiscount: null, priceHt: 40, ...over }) as Parameters<typeof unusedVoucher>[0]
  const own = { discountId: "d", code: "MEMBER50", source: "membership" as const, voucherCode: null, amountHt: -20 }

  it("is silent when none was sent, or it was used", () => {
    expect(unusedVoucher(saved({ appliedDiscount: own }), {})).toBeNull()
    expect(unusedVoucher(saved({ voucherCode: "K7PM-4XQ2" }), { voucherCode: "K7PM-4XQ2" })).toBeNull()
  })

  it("says why it stays open", () => {
    const sent = { voucherCode: "K7PM-4XQ2" }
    expect(unusedVoucher(saved({ appliedDiscount: own }), sent)).toBe("Their own discount is larger, so the voucher stays open.")
    expect(unusedVoucher(saved({ priceHt: null }), sent)).toBe("Credits pay for the room, so the voucher stays open.")
    expect(unusedVoucher(saved({ priceHt: 0 }), sent)).toBe("There is nothing to take off, so the voucher stays open.")
  })

  it("says that a free booking uses none", () => {
    const sent = { voucherCode: "K7PM-4XQ2" }
    expect(unusedVoucher(saved({ isFree: true, priceHt: null }), sent)).toBe("The booking is free, so the voucher stays open.")
    expect(unusedVoucher(saved({ isFree: true, priceHt: null }), { ...sent, before: "K7PM-4XQ2" })).toBe("The booking is free, so the voucher is not used any more.")
  })

  it("says that the one the booking had is used no more", () => {
    expect(unusedVoucher(saved({ appliedDiscount: own }), { voucherCode: "K7PM-4XQ2", before: "K7PM-4XQ2" })).toBe(
      "Their own discount is larger, so the voucher is not used any more.",
    )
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
