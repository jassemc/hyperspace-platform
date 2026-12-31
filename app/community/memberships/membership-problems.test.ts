import { describe, expect, it } from "vitest"
import { withDiscountWords } from "./membership-problems"

const said = (problemType: string, error: string) => withDiscountWords({ success: false, problemType, error, status: 422 }).error

describe("withDiscountWords", () => {
  it("names the discount in words of the desk", () => {
    expect(said("discounts_not_combinable", 'Discount "SUMMER" cannot be combined with "STUDENT"')).toBe("SUMMER cannot be combined with STUDENT.")
    expect(said("discount_already_given", 'Discount "STUDENT" is on this membership already')).toBe("STUDENT is on this membership already.")
    expect(said("discount_not_eligible", 'Discount "STUDENT" is not for "Part time": remove it with this change')).toBe(
      "STUDENT cannot be used for this membership. Take it off and try again."
    )
  })
  it("asks for another day when the last day is over", () => {
    expect(said("discount_not_eligible", 'The last day of discount "STUDENT" is over')).toBe("The last day of STUDENT is over. Choose a later one.")
  })
  it("has a sentence when the answer names none", () => {
    expect(said("discounts_not_combinable", "x")).toBe("These discounts cannot be combined.")
    expect(said("discount_not_eligible", "x")).toBe("One of the discounts cannot be used for this membership. Take it off and try again.")
  })
  it("says to reload when there are several", () => {
    expect(said("membership_has_several_discounts", "x")).toBe("This membership has several discounts. Reload the page and try again.")
  })
  it("leaves any other refusal as it is", () => {
    const other = { success: false, problemType: "plan_archived", error: "x" }
    expect(withDiscountWords(other)).toBe(other)
  })
})
