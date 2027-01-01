import { describe, expect, it } from "vitest"
import type { DiscountDto, MembershipDto } from "@/lib/service/HsService"
import { addableDiscounts, addedDiscountWords, lastDayHint, takenDiscounts } from "./added-discount"

const discount = (code: string, over: Partial<DiscountDto> = {}) => ({ id: `d-${code}`, code, kind: "plan", percentOff: 20, ...over }) as DiscountDto
const student = discount("STUDENT")
const week = discount("FREEWEEK", { percentOff: null, freeCount: 1, freeUnit: "week" })
const rooms = discount("ROOM10", { kind: "resource_rate" })
const nextBill = { startsAt: "2027-02-01", totalHt: 100, lines: [] }
const membership = (given: DiscountDto[] = [], kind = "recurring", over: Partial<MembershipDto> = {}) =>
  ({
    planSnapshot: { plan: { kind, cycleMonths: 1 }, extras: [] },
    discounts: given.map(({ id, ...rest }) => ({ ...rest, id: `row-${id}`, discountId: id })),
    nextBill: kind === "one_off" ? null : nextBill,
    ...over,
  }) as unknown as MembershipDto

describe("addableDiscounts", () => {
  const codes = (given: DiscountDto[], kind?: string) => addableDiscounts([student, week, rooms], membership(given, kind)).map(({ code }) => code)

  it("leaves out those the membership has, but free time can be given twice", () => {
    expect(codes([])).toEqual(["STUDENT", "FREEWEEK", "ROOM10"])
    expect(codes([student, week])).toEqual(["FREEWEEK", "ROOM10"])
  })

  it("knows which cannot be given again, by a voucher either", () => {
    expect(takenDiscounts(membership([student, week]))).toEqual(["d-STUDENT"])
  })

  it("has only those for rooms once the only bill of a plan is made", () => {
    expect(codes([], "one_off")).toEqual(["ROOM10"])
    expect(codes([rooms], "one_off")).toEqual([])
  })
})

describe("addedDiscountWords", () => {
  it("tells a discount off the plan from one for rooms", () => {
    expect(addedDiscountWords(membership(), student)).toBe("It counts from the next bill on. Bills already made stay.")
    expect(addedDiscountWords(membership(), rooms)).toBe("New room bookings get it. Bookings already made stay.")
    expect(addedDiscountWords(membership(), undefined)).toBe("Bills and bookings already made stay.")
  })

  it("does not say that it counts when its last day comes first", () => {
    expect(addedDiscountWords(membership(), student, "2027-01-31")).toBeUndefined()
    expect(addedDiscountWords(membership(), student, "2027-02-01")).toBe("It counts from the next bill on. Bills already made stay.")
    expect(addedDiscountWords(membership(), rooms, "2027-01-31")).toBe("New room bookings get it. Bookings already made stay.")
  })

  it("promises no next bill where none will come", () => {
    const last = membership([], "recurring", { nextBill: null })
    const words = "No further bill will come, so only a discount on room bookings can still count."
    expect(addedDiscountWords(last, undefined)).toBe(words)
    expect(addedDiscountWords(last, student)).toBe(words)
    expect(addedDiscountWords(last, rooms)).toBe("New room bookings get it. Bookings already made stay.")
    expect(addedDiscountWords(membership([], "one_off"), rooms)).toMatch(/^This plan is sold once/)
  })
})

describe("lastDayHint", () => {
  it("warns about a last day before the next bill", () => {
    expect(lastDayHint(student, "2027-01-31", nextBill, "2027-01-10")).toBe("The next bill is on 1 Feb, so it will not count.")
  })

  it("has nothing to say when it counts, or is for rooms", () => {
    expect(lastDayHint(student, "2027-02-01", nextBill, "2027-01-10")).toBeUndefined()
    expect(lastDayHint(student, "", nextBill, "2027-01-10")).toBeUndefined()
    expect(lastDayHint(rooms, "2027-01-31", nextBill, "2027-01-10")).toBeUndefined()
    expect(lastDayHint(student, "2027-01-31", null, "2027-01-10")).toBeUndefined()
  })
})
