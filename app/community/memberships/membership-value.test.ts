import { describe, expect, it } from "vitest"
import type { MembershipDiscountDto, MembershipDto } from "@/lib/service/HsService"
import { discountLine, discountRows, membershipValue, nextBillLines, valueBreakdown } from "./membership-value"

const locker = { extraId: "locker", name: "Locker", priceHt: 20, vatRate: 7 }
const discount = (code: string, over: Partial<MembershipDiscountDto> = {}) =>
  ({ id: code.toLowerCase(), discountId: `d-${code}`, code, kind: "plan", percentOff: 20, planFeeOnly: true, combinable: true, ...over }) as MembershipDiscountDto
const student = discount("STUDENT")
const loyal = discount("LOYAL", { percentOff: null, amountOffHt: 30 })
const launch = discount("LAUNCH", { durationCycles: 3, billsLeft: 2 })
const week = discount("FREEWEEK", { percentOff: null, freeCount: 1, freeUnit: "week", freeDaysLeft: 7 })
const rooms = discount("ROOM10", { kind: "resource_rate", percentOff: 10 })
// Not what the snapshot would add up to: the figures shown have to be the API's.
const cycle = { planListHt: 400, planDiscountHt: -80, planHt: 320, extrasHt: 20, extrasDiscountHt: 0, discountHt: -80, totalHt: 335 }

const membership = (over: Partial<MembershipDto> = {}, kind = "recurring") =>
  ({
    status: "active",
    planSnapshot: { plan: { kind, priceHt: 400, cycleMonths: 1 }, extras: [locker] },
    discounts: [student],
    runningBillDiscounts: [],
    cycle,
    ...over,
  }) as unknown as MembershipDto
const sold = (over: Partial<MembershipDto> = {}, kind?: string) => membershipValue(membership(over, kind))
const codes = (rows: { code: string }[]) => rows.map(({ code }) => code)

describe("membershipValue", () => {
  it("shows the figures the API gives and adds up none itself", () => {
    expect(sold()).toMatchObject({ ...cycle, extras: [locker] })
  })

  it("has the discounts behind the usual price: those of the plan that last always", () => {
    expect(codes(sold({ discounts: [student, launch, week, loyal, rooms] }).discounts)).toEqual(["STUDENT", "LOYAL"])
  })

  it("has every one on the only bill of a plan sold once", () => {
    expect(codes(sold({ discounts: [student, launch, rooms] }, "one_off").discounts)).toEqual(["STUDENT", "LAUNCH"])
  })
})

describe("valueBreakdown", () => {
  const plain = { planSnapshot: { plan: { kind: "recurring", priceHt: 400 }, extras: [] } }

  it("says what the total is made of", () => {
    expect(valueBreakdown(sold())).toBe("400 TND plan + 1 extra (20 TND) − 80 TND (STUDENT)")
    expect(valueBreakdown(sold(plain))).toBe("400 TND plan − 80 TND (STUDENT)")
  })

  it("names every code", () => {
    expect(valueBreakdown(sold({ ...plain, discounts: [student, loyal] }))).toBe("400 TND plan − 80 TND (STUDENT, LOYAL)")
  })

  it("has nothing to explain for a plan alone", () => {
    const alone = { ...cycle, planDiscountHt: 0, planHt: 400, extrasHt: 0, discountHt: 0, totalHt: 400 }
    expect(valueBreakdown(sold({ ...plain, discounts: [], cycle: alone }))).toBeNull()
    expect(valueBreakdown(sold({ ...plain, discounts: [week, rooms], cycle: alone }))).toBeNull()
  })
})

describe("discountLine", () => {
  const today = "2026-12-31"
  const line = (one: MembershipDiscountDto, cycleMonths: number | null = 1) => discountLine(one, today, cycleMonths)

  it("says what it takes off", () => {
    expect(line(student)).toMatchObject({ title: "STUDENT", value: "20% off the plan" })
    expect(line(discount("OLD", { planFeeOnly: false })).value).toBe("20% off the plan and extras")
    expect(line(loyal).value).toBe("30 TND HT off the plan")
    expect(line(week).value).toBe("1 free week")
    expect(line(rooms).value).toBe("10% off room bookings")
  })

  it("says that it lasts, and until when", () => {
    expect(line(student).lasts).toBe("always")
    expect(line(discount("X", { lastDay: "2027-09-30" })).lasts).toBe("always, until 30 Sept 2027")
    expect(line(discount("X", { lastDay: today })).lasts).toBe("always, until today")
  })

  it("counts the bills it still is on", () => {
    expect(line(discount("X", { billsLeft: 1 })).lasts).toBe("on the next bill")
    expect(line(launch).lasts).toBe("on the next 2 bills")
    expect(line(discount("X", { billsLeft: 2, lastDay: "2027-09-30" })).lasts).toBe("on the next 2 bills, until 30 Sept 2027")
  })

  it("counts free days only when the next bill does not take them all, at 30 a month", () => {
    const free = (freeDaysLeft: number) => discount("FREE", { percentOff: null, freeCount: 1, freeUnit: "month", freeDaysLeft })
    expect(line(free(7)).lasts).toBe("on the next bill")
    expect(line(free(30)).lasts).toBe("on the next bill")
    expect(line(free(45)).lasts).toBe("45 free days left")
    expect(line(free(45), 3).lasts).toBe("on the next bill")
  })

  it("is on the only bill of a plan sold once, but goes on for rooms", () => {
    expect(line(student, null).lasts).toBe("on its only bill")
    expect(line(rooms, null).lasts).toBe("always")
  })
})

describe("discountRows", () => {
  const rows = (over: Partial<MembershipDto>, kind?: string) =>
    discountRows(membership(over, kind), "2026-12-31").map(({ title, lasts, removable }) => [title, lasts, removable])

  it("lets staff remove each one, but not what is on the current bill only", () => {
    expect(rows({ discounts: [student, rooms], runningBillDiscounts: [week] })).toEqual([
      ["STUDENT", "always", true],
      ["ROOM10", "always", true],
      ["FREEWEEK", "on the current bill only", false],
    ])
  })

  it("keeps the one on the bill of a plan sold once", () => {
    expect(rows({ discounts: [student, rooms] }, "one_off")).toEqual([
      ["STUDENT", "on its only bill", false],
      ["ROOM10", "always", true],
    ])
  })

  it("removes nothing from a cancelled or ended membership", () => {
    expect(rows({ cancelledAt: "2026-12-01" })).toEqual([["STUDENT", "always", false]])
    expect(rows({ status: "ended", runningBillDiscounts: [week] })).toEqual([
      ["STUDENT", "always", false],
      ["FREEWEEK", "on the last bill only", false],
    ])
  })
})

it("names the lines of the next bill and leaves their amounts to the API", () => {
  const line = (kind: string, amountHt: number, discountCode: string | null = null) => ({ kind, amountHt, discountCode, description: "x", vatRate: 19 })
  const lines = [line("plan_fee", 400, "STUDENT"), line("plan_fee", 20), line("discount", -80, "STUDENT"), line("deposit", 100)]
  expect(nextBillLines({ startsAt: "2027-02-01", totalHt: 440, lines } as never)).toEqual([
    { label: "Plan", amount: "400 TND" },
    { label: "Extra", amount: "20 TND" },
    { label: "Discount STUDENT", amount: "-80 TND" },
    { label: "Deposit to add", amount: "100 TND" },
  ])
})
