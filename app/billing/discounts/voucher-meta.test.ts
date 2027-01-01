import { describe, expect, it } from "vitest"
import type { DiscountDto, VoucherDto } from "@/lib/service/HsService"
import { givenTo, opensAgain, startingLastDay, voucherGives, voucherOptions, voucherState, voucherUse } from "./voucher-meta"

const today = "2027-01-10"
const open = { state: "open", usedAt: null, validUntil: "2027-03-31", membershipId: null, bookingId: null } as VoucherDto

describe("voucherState", () => {
  it("says how a voucher stands, and since when", () => {
    expect(voucherState(open)).toEqual({ label: "Open", tone: "good" })
    expect(voucherState({ ...open, state: "used", usedAt: "2027-01-03T10:00:00Z" }).label).toBe("Used on 3 Jan 2027")
    expect(voucherState({ ...open, state: "expired" }).label).toBe("Over since 31 Mar 2027")
    expect(voucherState({ ...open, state: "cancelled" }).label).toBe("Cancelled")
  })
  it("counts the day of use in Tunis", () => {
    expect(voucherState({ ...open, state: "used", usedAt: "2027-01-02T23:30:00Z" }).label).toBe("Used on 3 Jan 2027")
  })
})

it("names the person, else the free text, else nobody", () => {
  expect(givenTo({ member: { id: "m-1", name: "Sami Ben Ali" }, holderName: "x" })).toBe("Sami Ben Ali")
  expect(givenTo({ member: null, holderName: "Sara's friend" })).toBe("Sara's friend")
  expect(givenTo({ member: null, holderName: null })).toBe("Nobody in particular")
})

it("fills in the last day of the discount, else 3 months from today", () => {
  expect(startingLastDay({ validUntil: "2027-02-01" }, today)).toBe("2027-02-01")
  expect(startingLastDay({ validUntil: null }, today)).toBe("2027-04-10")
  expect(startingLastDay(undefined, "2026-11-30")).toBe("2027-02-28")
})

it("opens where it was used", () => {
  expect(voucherUse({ ...open, membershipId: "ms-1" })).toEqual({ href: "/community/memberships/ms-1", label: "See the membership" })
  expect(voucherUse({ ...open, bookingId: "b-1" })).toEqual({ href: "/booking/bookings?booking=b-1", label: "See the booking" })
  expect(voucherUse(open)).toBeNull()
})

it("says what it gives, and for what", () => {
  const nothing = { percentOff: null, amountOffHt: null, freeCount: null, freeUnit: null }
  expect(voucherGives({ ...nothing, kind: "plan", freeCount: 1, freeUnit: "week" })).toBe("1 free week, for a membership")
  expect(voucherGives({ ...nothing, kind: "resource_rate", percentOff: 20 })).toBe("20%, for a room")
})

it("offers only the discounts that can be given today", () => {
  const discount = { id: "d-1", code: "FREEWEEK", name: "Free week", kind: "plan", status: "active", freeCount: 1, freeUnit: "week", validFrom: null, validUntil: null } as DiscountDto
  const all = [
    discount,
    { ...discount, id: "d-2", status: "archived" as const },
    { ...discount, id: "d-3", validFrom: "2027-01-11" },
    { ...discount, id: "d-4", validUntil: "2027-01-09" },
  ]
  expect(voucherOptions(all, today)).toEqual([{ id: "d-1", title: "FREEWEEK", detail: "Free week, 1 free week, for a membership" }])
})

it("says when the vouchers of a membership can be used again", () => {
  expect(opensAgain([])).toBeNull()
  expect(opensAgain(["K7PM-4XQ2"])).toBe("Voucher K7PM-4XQ2 can then be used again, if no bill used it yet and its last day is not over.")
  expect(opensAgain(["K7PM-4XQ2", "AB2C-9XYZ"])).toBe(
    "Vouchers K7PM-4XQ2 and AB2C-9XYZ can then be used again, each if no bill used it yet and its last day is not over.",
  )
})
