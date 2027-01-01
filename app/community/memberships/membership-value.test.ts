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
const cycle = { planListHt: 400, planDiscountHt: -80, planHt: 320, extrasHt: 20, extrasDiscountHt: 0, discountHt: -80, totalHt: 335, planListTtc: 476, extrasTtc: 21.4, discountTtc: -95.2, totalTtc: 402.2 }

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
    expect(valueBreakdown(sold())).toBe("476 TND plan + 1 extra (21.4 TND) − 95.2 TND (STUDENT)")
    expect(valueBreakdown(sold(plain))).toBe("476 TND plan − 95.2 TND (STUDENT)")
  })

  it("names every code", () => {
    expect(valueBreakdown(sold({ ...plain, discounts: [student, loyal] }))).toBe("476 TND plan − 95.2 TND (STUDENT, LOYAL)")
  })

  it("has nothing to explain for a plan alone", () => {
    const alone = { ...cycle, planDiscountHt: 0, planHt: 400, extrasHt: 0, discountHt: 0, totalHt: 400, extrasTtc: 0, discountTtc: 0, totalTtc: 476 }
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

  const month = (code: string, freeDaysLeft = 30) => discount(code, { percentOff: null, freeCount: 1, freeUnit: "month", freeDaysLeft })
  const lasts = (discounts: MembershipDiscountDto[], over: Partial<MembershipDto> = {}) => rows({ discounts, ...over }).map(([, words]) => words)
  const billWith = (...codes: string[]) =>
    ({
      startsAt: "2027-02-01",
      totalHt: 0,
      lines: [{ kind: "plan_fee", amountHt: 400, discountCode: codes[0] ?? null }, ...codes.map((discountCode) => ({ kind: "discount", amountHt: -1, discountCode }))],
    }) as unknown as MembershipDto["nextBill"]

  it("shares the free days of one bill, the oldest first", () => {
    expect(lasts([month("A"), month("B")])).toEqual(["on the next bill", "after the other free time"])
    expect(lasts([month("A", 7), month("B", 7)])).toEqual(["on the next bill", "on the next bill"])
    expect(lasts([month("A", 7), month("B")])).toEqual(["on the next bill", "30 free days left"])
    expect(lasts([month("A", 45), month("B", 7)])).toEqual(["45 free days left", "after the other free time"])
  })

  it("leaves the days of a bill to those that count on it", () => {
    const over = { ...month("A"), lastDay: "2027-01-10" }
    const hours = discount("HOURS", { kind: "resource_rate", percentOff: null, freeCount: 2, freeUnit: "hour", freeDaysLeft: 0 })
    expect(lasts([over, hours, month("B")], { nextBill: billWith("B") })[2]).toBe("on the next bill")
  })

  it("does not promise a next bill when none will come", () => {
    expect(lasts([student, launch, month("A"), rooms], { nextBill: null })).toEqual([
      "on no further bill",
      "on no further bill",
      "on no further bill",
      "always",
    ])
  })

  it("says when its last day comes before the next bill", () => {
    const until = (lastDay: string, over: Partial<MembershipDiscountDto> = {}) => ({ ...launch, lastDay, ...over })
    expect(lasts([until("2027-01-10"), until("2027-02-01"), until("2027-01-10", { kind: "resource_rate", billsLeft: null })], { nextBill: billWith("LAUNCH") })).toEqual([
      "ends 10 Jan 2027, before the next bill",
      "on the next 2 bills, until 1 Feb 2027",
      "always, until 10 Jan 2027",
    ])
  })

  it("says when the next bill comes without it, as after a planned move that takes it off", () => {
    const plannedChange = { cycleMonths: 1, priceOnly: false } as MembershipDto["plannedChange"]
    expect(lasts([student, { ...loyal, lastDay: "2027-09-30" }, rooms], { nextBill: billWith("LOYAL"), plannedChange })).toEqual([
      "not on the next bill",
      "always, until 30 Sept 2027",
      "always",
    ])
    // The fee line names a code too, but takes nothing off.
    const feeOnly = { startsAt: "2027-02-01", totalHt: 0, lines: [{ kind: "plan_fee", amountHt: 400, discountCode: "STUDENT" }] }
    expect(lasts([student], { nextBill: feeOnly as never })).toEqual(["not on the next bill"])
  })

  it("says the same of free time and limited discounts that find nothing left to pay", () => {
    const all = discount("ALL", { percentOff: 100 })
    expect(lasts([all, launch, week], { nextBill: billWith("ALL") })).toEqual(["always", "not on the next bill", "not on the next bill"])
  })

  it("shares the free days among those on the next bill, also two with one code", () => {
    expect(lasts([month("A"), month("B")], { nextBill: billWith("B") })).toEqual(["not on the next bill", "on the next bill"])
    expect(lasts([month("A"), month("A")], { nextBill: billWith("A") })).toEqual(["on the next bill", "after the other free time"])
  })

  it("counts free days in the cycle of the plan it moves to", () => {
    const plannedChange = { cycleMonths: 3, priceOnly: false } as MembershipDto["plannedChange"]
    expect(lasts([month("A", 45)], { nextBill: billWith("A"), plannedChange })).toEqual(["on the next bill"])
    expect(lasts([month("A", 45)], { nextBill: billWith("A") })).toEqual(["45 free days left"])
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
  const line = (kind: string, amountHt: number, discountCode: string | null = null) => ({ kind, amountHt, vat: amountHt * 0.19, discountCode, description: "x", vatRate: 19 })
  const lines = [line("plan_fee", 400, "STUDENT"), line("plan_fee", 20), line("discount", -80, "STUDENT"), line("deposit", 100)]
  expect(nextBillLines({ startsAt: "2027-02-01", totalHt: 440, lines } as never)).toEqual([
    { label: "Plan", amount: "476 TND" },
    { label: "Extra", amount: "23.8 TND" },
    { label: "Discount STUDENT", amount: "-95.2 TND" },
    { label: "Deposit to add", amount: "119 TND" },
  ])
})
