import { describe, expect, it } from "vitest"
import type { DiscountDto } from "@/lib/service/HsService"
import { discountsMessage, discountsProblem, givenDiscounts, postedDiscounts } from "./chosen-discounts"

const discount = (code: string, over: Partial<DiscountDto> = {}) =>
  ({ id: code.toLowerCase(), code, name: code, kind: "plan", percentOff: 20, combinable: true, ...over }) as DiscountDto
const student = discount("STUDENT")
const summer = discount("SUMMER", { combinable: false })
const week = discount("FREEWEEK", { percentOff: null, freeCount: 1, freeUnit: "week" })
const rooms = discount("ROOM10", { kind: "resource_rate" })
const offered = [student, summer, week, rooms]
const choose = (...codes: string[]) => codes.map((code) => ({ discountId: code.toLowerCase(), lastDay: "" }))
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
