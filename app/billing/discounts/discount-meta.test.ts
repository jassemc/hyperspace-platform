import { describe, expect, it } from "vitest"
import type { DiscountDto } from "@/lib/service/HsService"
import { canBeGiven, discountsForPlan, discountState, formatDiscountValue, lastsWords, validity } from "./discount-meta"

const today = "2027-01-10"
const active = { status: "active" as const, validFrom: null, validUntil: null }

describe("discountState", () => {
  it("counts the first and the last day in", () => {
    expect(discountState({ ...active, validFrom: today, validUntil: today }, today)).toBe("Can be used")
    expect(discountState(active, today)).toBe("Can be used")
  })
  it("says why a code does not work", () => {
    expect(discountState({ ...active, validFrom: "2027-01-11" }, today)).toBe("Not started")
    expect(discountState({ ...active, validUntil: "2027-01-09" }, today)).toBe("Ended")
    expect(discountState({ ...active, status: "archived", validUntil: "2027-01-09" }, today)).toBe("Archived")
  })
})

it("says when it can be given", () => {
  expect(validity(active)).toBe("Any time")
  expect(validity({ validFrom: "2027-01-11", validUntil: "2027-02-01" })).toBe("11 Jan 2027 to 1 Feb 2027")
  expect(validity({ validFrom: null, validUntil: "2027-02-01" })).toBe("Until 1 Feb 2027")
})

describe("canBeGiven", () => {
  const always = { ...active, kind: "plan" as const, appliesToAll: true, planIds: [], freeCount: null }
  it("takes those for the plan that are in use now", () => {
    expect(canBeGiven(always, "p-1", false, today)).toBe(true)
    expect(canBeGiven({ ...always, appliesToAll: false, planIds: ["p-1"] }, "p-1", false, today)).toBe(true)
    expect(canBeGiven({ ...always, appliesToAll: false, planIds: ["p-2"] }, "p-1", false, today)).toBe(false)
    expect(canBeGiven({ ...always, status: "archived" }, "p-1", false, today)).toBe(false)
    expect(canBeGiven({ ...always, validUntil: "2027-01-09" }, "p-1", false, today)).toBe(false)
  })
  it("has no free time for a plan sold once", () => {
    expect(canBeGiven({ ...always, freeCount: 1 }, "p-1", true, today)).toBe(false)
    expect(canBeGiven({ ...always, freeCount: 1 }, "p-1", false, today)).toBe(true)
  })
  it("takes one for rooms with any plan", () => {
    expect(canBeGiven({ ...always, kind: "resource_rate", appliesToAll: false }, "p-1", true, today)).toBe(true)
  })
  it("has no free time in a room, which a membership would give at every booking", () => {
    expect(canBeGiven({ ...always, kind: "resource_rate", freeCount: 2 }, "p-1", false, today)).toBe(false)
  })
})

describe("formatDiscountValue", () => {
  it("says free time in words", () => {
    expect(formatDiscountValue({ freeCount: 1, freeUnit: "week" })).toBe("1 free week")
    expect(formatDiscountValue({ freeCount: 2, freeUnit: "month" })).toBe("2 free months")
    expect(formatDiscountValue({ freeCount: 10, freeUnit: "day" })).toBe("10 free days")
    expect(formatDiscountValue({ freeCount: 2, freeUnit: "hour" })).toBe("2 free hours")
    expect(formatDiscountValue({ freeCount: 1, freeUnit: "day" })).toBe("1 free day")
  })
  it("keeps the words for a percent", () => {
    expect(formatDiscountValue({ percentOff: 20, freeCount: null, freeUnit: null })).toBe("20%")
  })
})

it("says how long it lasts", () => {
  expect(lastsWords({ durationCycles: null, freeCount: null })).toBe("always")
  expect(lastsWords({ durationCycles: 1 })).toBe("on one bill")
  expect(lastsWords({ durationCycles: 3 })).toBe("on 3 bills")
  expect(lastsWords({ durationCycles: null, freeCount: 1 })).toBe("until used up")
})

describe("discountsForPlan", () => {
  const room = (id: string, freeCount: number | null = null) => ({ id, freeCount }) as DiscountDto
  it("leaves out free hours and days, which a plan would give at every booking, but keeps one it has", () => {
    const all = [room("ten"), room("two-hours", 2), room("one-day", 1)]
    expect(discountsForPlan(all, []).map(({ id }) => id)).toEqual(["ten"])
    expect(discountsForPlan(all, ["one-day"]).map(({ id }) => id)).toEqual(["ten", "one-day"])
  })
})
