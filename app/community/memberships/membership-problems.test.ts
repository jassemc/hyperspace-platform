import { describe, expect, it } from "vitest"
import { keepDoubt, priceError, withDiscountWords } from "./membership-problems"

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
  it("leaves any other refusal as it is", () => {
    const other = { success: false, problemType: "plan_archived", error: "x" }
    expect(withDiscountWords(other)).toBe(other)
  })
})

describe("withDiscountWords for a voucher", () => {
  it("shows the sentence of the API", () => {
    expect(said("voucher_used", "Voucher K7PM-4XQ2 was used on 3 Jan 2027 for a membership")).toBe("Voucher K7PM-4XQ2 was used on 3 Jan 2027 for a membership.")
    expect(said("voucher_expired", "The last day of voucher K7PM-4XQ2 was 31 Mar 2027")).toBe("The last day of voucher K7PM-4XQ2 was 31 Mar 2027.")
    expect(said("voucher_wrong_kind", "This voucher is for a room, not for a membership")).toBe("This voucher is for a room, not for a membership.")
    expect(said("discount_not_eligible", "Voucher K7PM-4XQ2 is not for this plan")).toBe("Voucher K7PM-4XQ2 is not for this plan.")
  })
  it("says it like the field when the code is unknown", () => {
    expect(said("voucher_not_found", 'No voucher has the code "ABC"')).toBe("This code does not exist.")
  })
})

describe("keepDoubt", () => {
  const used = { success: false, problemType: "voucher_used", error: "x" }

  it("says that the first try may have worked when the voucher is used at the second", () => {
    expect(keepDoubt(used, true)).toMatchObject({
      error: "This voucher was just used, so the sale may be saved already. Look at the person’s page first.",
      unsure: true,
    })
    expect(keepDoubt(used, true, "x y").error).toBe("x y")
  })
  it("changes nothing when every answer was clear, or when it is saved", () => {
    expect(keepDoubt(used, undefined)).toBe(used)
    expect(keepDoubt({ success: true }, true)).toEqual({ success: true })
  })
  it("says it too when the opportunity is closed at the second try", () => {
    const closed = { success: false, problemType: "opportunity_already_closed", error: "x" }
    expect(keepDoubt(closed, true).error).toBe("This opportunity is closed now, so the sale may be saved already. Look at the person’s page first.")
    expect(keepDoubt(closed, undefined)).toBe(closed)
  })
  it("keeps the doubt after another refusal", () => {
    expect(keepDoubt({ success: false, problemType: "plan_archived", error: "x" }, true)).toMatchObject({ error: "x", unsure: true })
  })
})

describe("priceError", () => {
  const used = { error: "Voucher K7PM-4XQ2 was used on 3 Jan 2027 for a membership.", problemType: "voucher_used" }

  it("says that the sale may be saved when the price is asked again after an unclear save", () => {
    expect(priceError(used, true)).toBe("This voucher was just used, so the sale may be saved already. Look at the person’s page first.")
    expect(priceError(used, undefined)).toBe(used.error)
  })
  it("does not say to reopen an opportunity that the unclear save may have won", () => {
    const closed = { error: "This opportunity is already closed (won/lost) — reopen it first", problemType: "opportunity_already_closed" }
    expect(priceError(closed, true)).toBe("This opportunity is closed now, so the sale may be saved already. Look at the person’s page first.")
    expect(priceError(closed, undefined)).toBe(closed.error)
  })
  it("is nothing for a price that is there", () => {
    expect(priceError({ error: null }, true)).toBeNull()
  })
})
