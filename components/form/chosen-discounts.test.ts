import { describe, expect, it } from "vitest"
import type { DiscountDto, VoucherDto } from "@/lib/service/HsService"
import { discountsMessage, discountsProblem, givenDiscounts, postedDiscounts, voucherUnfit, withFound } from "./chosen-discounts"

const discount = (code: string, over: Partial<DiscountDto> = {}) =>
  ({ id: code.toLowerCase(), code, name: code, kind: "plan", percentOff: 20, combinable: true, ...over }) as DiscountDto
const student = discount("STUDENT")
const summer = discount("SUMMER", { combinable: false })
const week = discount("FREEWEEK", { percentOff: null, freeCount: 1, freeUnit: "week" })
const rooms = discount("ROOM10", { kind: "resource_rate" })
const offered = [student, summer, week, rooms]
const choose = (...codes: string[]) => codes.map((code) => ({ discountId: code.toLowerCase(), lastDay: "" }))
const voucher = (from: DiscountDto, over: Partial<VoucherDto> = {}) =>
  ({
    id: `v-${from.id}`,
    code: "K7PM-4XQ2",
    discountId: from.id,
    discountCode: from.code,
    discountName: from.name,
    kind: from.kind,
    freeCount: from.freeCount ?? null,
    combinable: from.combinable,
    scope: { all: true, ids: [] },
    ...over,
  }) as VoucherDto
const typed = (from: DiscountDto, over?: Partial<VoucherDto>) => ({ voucher: voucher(from, over), lastDay: "" })
const kept = (from: DiscountDto) => ({ ...from, discountId: from.id })

describe("discountsMessage", () => {
  const said = (over: Partial<Parameters<typeof discountsMessage>[0]> = {}) =>
    discountsMessage({ plan: "chosen", loading: false, failed: false, offered: 2, taken: 0, chosen: 0, problem: null, ...over })

  it("asks for a plan only where one can be chosen", () => {
    expect(said({ plan: "none" })).toBe("Choose a plan first.")
    expect(said({ plan: "loading" })).toBe("Loading…")
    expect(said({ plan: "failed" })).toBe("The plan could not be loaded. Close the form and open it again to give a discount.")
  })
  it("says why there is nothing to choose", () => {
    expect(said({ failed: true })).toBe("The discounts could not be loaded. Close the form and open it again to use one.")
    expect(said({ loading: true })).toBe("Loading…")
    expect(said({ offered: 0 })).toBe("There is no discount for this plan.")
    expect(said({ offered: 0, taken: 1 })).toBe("There is no other discount for this plan.")
    // A voucher can be there all the same.
    expect(said({ offered: 0, chosen: 1 })).toBeNull()
  })
  it("then says what is wrong with those chosen", () => {
    expect(said()).toBe("None yet.")
    expect(said({ chosen: 1 })).toBeNull()
    expect(said({ chosen: 1, problem: "x" })).toBe("x")
  })
})

describe("discountsProblem", () => {
  it("names both when one cannot be combined, whichever came first", () => {
    expect(discountsProblem(offered, choose("STUDENT", "SUMMER"))).toBe("SUMMER cannot be combined with STUDENT.")
    expect(discountsProblem(offered, choose("SUMMER", "FREEWEEK"))).toBe("SUMMER cannot be combined with FREEWEEK.")
  })
  it("allows what goes together, and one for rooms beside any", () => {
    expect(discountsProblem(offered, choose("STUDENT", "FREEWEEK"))).toBeNull()
    expect(discountsProblem(offered, choose("SUMMER", "ROOM10"))).toBeNull()
    expect(discountsProblem(offered, choose("SUMMER"))).toBeNull()
  })
  it("looks at those the membership keeps, but not at one that is given again", () => {
    expect(discountsProblem(offered, choose("STUDENT"), { beside: [kept(summer)] })).toBe("SUMMER cannot be combined with STUDENT.")
    expect(discountsProblem(offered, choose("SUMMER"), { beside: [kept(summer)] })).toBeNull()
    // Two that stand together already are not this form's to refuse.
    expect(discountsProblem(offered, [], { beside: [kept(summer), kept(student)] })).toBeNull()
  })
  it("says when a last day comes before the first", () => {
    const chosen = [{ discountId: "student", lastDay: "2027-01-31" }]
    expect(discountsProblem(offered, chosen, { firstDay: "2027-02-01" })).toBe("The last day of STUDENT is before the first day.")
    expect(discountsProblem(offered, chosen, { firstDay: "2027-01-31" })).toBeNull()
  })
})

describe("a voucher among them", () => {
  const plan = { id: "p-1", kind: "recurring" as const }

  it("follows the same rules as its discount", () => {
    expect(discountsProblem(offered, [...choose("STUDENT"), typed(summer)])).toBe("SUMMER cannot be combined with STUDENT.")
    expect(discountsProblem(offered, [...choose("STUDENT"), typed(student)])).toBe("STUDENT is given twice. Take one off.")
    expect(discountsProblem(offered, [typed(student)], { taken: ["student"] })).toBe("STUDENT is on this membership already.")
    expect(discountsProblem(offered, [...choose("FREEWEEK"), typed(week)])).toBeNull()
  })

  it("is not mixed up with one whose discount is gone", () => {
    const gone = { ...kept(summer), discountId: null }
    expect(discountsProblem(offered, [typed(student, { discountId: null })], { beside: [gone] })).toBe("SUMMER cannot be combined with STUDENT.")
  })

  it("has to fit the plan, also when that is chosen again", () => {
    const only = { scope: { all: false, ids: ["p-2"] } }
    expect(voucherUnfit(voucher(student, only), plan)).toBe("Voucher K7PM-4XQ2 is not for this plan.")
    expect(voucherUnfit(voucher(student, only), { ...plan, id: "p-2" })).toBeNull()
    expect(voucherUnfit(voucher(week), { ...plan, kind: "one_off" })).toBe("Voucher K7PM-4XQ2 gives free time, which a plan sold once cannot have.")
    expect(discountsProblem(offered, [typed(student, only)], { plan })).toBe("Voucher K7PM-4XQ2 is not for this plan.")
  })

  it("is added once", () => {
    const first = withFound(choose("STUDENT"), { voucher: voucher(week) }, { offered, plan })
    expect(first).toEqual({ value: [...choose("STUDENT"), typed(week)] })
    expect(withFound(first.value!, { voucher: voucher(week) }, { offered, plan })).toEqual({ refused: "Voucher K7PM-4XQ2 is in the list already." })
  })

  it("is not added when it does not fit the plan", () => {
    const found = { voucher: voucher(week) }
    expect(withFound([], found, { offered, plan: { ...plan, kind: "one_off" } }).refused).toMatch(/^Voucher K7PM-4XQ2 gives free time/)
  })

  it("is added as the discount when the code is one", () => {
    const add = (discount: DiscountDto, value = choose(), taken: string[] = []) => withFound(value, { discount }, { offered: [student, week], taken, plan })
    expect(add(student)).toEqual({ value: choose("STUDENT") })
    expect(add(student, choose("STUDENT"))).toEqual({ refused: "STUDENT is in the list already." })
    expect(add(rooms)).toEqual({ refused: "ROOM10 is not for this plan." })
    expect(add(discount("2FREEHOURS", { kind: "resource_rate", freeCount: 2, freeUnit: "hour" }))).toEqual({
      refused: "2FREEHOURS gives free time in a room, which is for one booking.",
    })
    expect(add(summer, [], ["summer"])).toEqual({ refused: "SUMMER is on this membership already." })
  })

  it("is added without the list of discounts, which a discount needs", () => {
    const unread = { offered: [], failed: true, plan }
    expect(withFound([], { voucher: voucher(week) }, unread)).toEqual({ value: [typed(week)] })
    expect(withFound([], { discount: student }, unread)).toEqual({ refused: "STUDENT cannot be added, as the discounts could not be loaded. Close the form and open it again." })
  })

  it("is sent by its code", () => {
    expect(givenDiscounts([typed(week), { ...typed(student), lastDay: "2027-09-30" }])).toStrictEqual([
      { voucherCode: "K7PM-4XQ2" },
      { voucherCode: "K7PM-4XQ2", lastDay: "2027-09-30" },
    ])
  })
})

describe("what is sent", () => {
  const chosen = [{ discountId: "student", lastDay: "2027-09-30" }, { discountId: "freeweek", lastDay: "" }]
  const given = [{ discountId: "student", lastDay: "2027-09-30" }, { discountId: "freeweek" }]

  it("leaves out a last day that was not chosen", () => {
    expect(givenDiscounts(chosen)).toStrictEqual(given)
  })
  it("reads what the form posts, and nothing when it posts none", () => {
    const data = new FormData()
    expect(postedDiscounts(data)).toEqual([])
    data.set("discounts", JSON.stringify(given))
    expect(postedDiscounts(data)).toStrictEqual(given)
  })
  it("refuses a list it cannot read, so a discount is never dropped unseen", () => {
    const data = new FormData()
    data.set("discounts", "[{")
    expect(() => postedDiscounts(data)).toThrow("The discounts could not be read. Close the form and open it again.")
  })
})
