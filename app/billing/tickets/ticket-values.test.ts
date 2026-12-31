import { describe, expect, it } from "vitest"
import type { ChargeDto } from "@/lib/service/HsService"
import { priceOnTicket, refundWords, soldLinks, timbreOf } from "./ticket-values"

const line = (fields: Partial<ChargeDto>) => ({ kind: "one_off", description: "Printing", membershipId: null, bookingId: null, ...fields }) as ChargeDto
const pass = line({ kind: "plan_fee", description: "Day pass", membershipId: "ms-1" })
const booking = line({ kind: "booking", description: "Meeting room", bookingId: "b-1" })

describe("refundWords", () => {
  it("says it gives back everything and leaves the pass as it is", () => {
    expect(refundWords({ totalTtc: 119, charges: [pass] })).toBe(
      "This gives back the whole receipt, 119 TND. It does not cancel the pass or the membership.",
    )
  })

  it("names what is on the ticket", () => {
    expect(refundWords({ totalTtc: 119, charges: [booking] })).toMatch(/It does not cancel the booking\.$/)
    expect(refundWords({ totalTtc: 119, charges: [pass, booking] })).toMatch(/It does not cancel the pass, the membership or the booking\.$/)
    expect(refundWords({ totalTtc: 119, charges: [line({})] })).toBe("This gives back the whole receipt, 119 TND.")
  })
})

describe("soldLinks", () => {
  it("opens each pass, membership and booking once, never by its discount", () => {
    const discount = line({ kind: "discount", description: "LAUNCH20", membershipId: "ms-1" })
    expect(soldLinks([discount, pass, pass, line({}), booking])).toEqual([
      { href: "/community/memberships/ms-1", label: "Day pass" },
      { href: "/booking/bookings?booking=b-1", label: "Meeting room" },
    ])
  })
})

describe("timbreOf", () => {
  it("is the amount to collect, or nothing to ask without one", () => {
    expect(timbreOf(1)).toEqual({ asked: true, amount: "1 TND" })
    expect(timbreOf(0)).toEqual({ asked: false, amount: null })
  })

  it("still asks how it is paid when it could not be loaded, and does not say 0", () => {
    expect(timbreOf(undefined)).toEqual({ asked: true, amount: null })
  })
})

describe("priceOnTicket", () => {
  it("leaves the timbre out, without float noise", () => {
    expect(priceOnTicket({ totalTtc: 120, stampDuty: 1 })).toBe(119)
    expect(priceOnTicket({ totalTtc: 1.3, stampDuty: 1 })).toBe(0.3)
  })
})
