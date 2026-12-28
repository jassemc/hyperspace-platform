import { describe, expect, it } from "vitest"
import { cadenceOf, cadences, includeLines, paidAs, withPayments } from "./plan-form-model"
import { newCredit } from "./plan-includes"

describe("how often a plan is paid", () => {
  it("starts with every month", () => {
    expect(cadenceOf()).toBe("1")
  })

  it("finds the button of a plan, or the one for another number of months", () => {
    expect(cadenceOf({ kind: "recurring", cycleMonths: 12 })).toBe("12")
    expect(cadenceOf({ kind: "recurring", cycleMonths: 5 })).toBe("other")
    expect(cadenceOf({ kind: "one_off", cycleMonths: null })).toBe("once")
  })

  it("turns the button into what the API takes", () => {
    expect(paidAs("3", "")).toEqual({ kind: "recurring", months: "3" })
    expect(paidAs("other", "5")).toEqual({ kind: "recurring", months: "5" })
    expect(paidAs("once", "5")).toEqual({ kind: "one_off", months: "" })
  })

  it("does not offer one time for a plan that repeats, which the API refuses", () => {
    expect(cadences("recurring").map(({ value }) => value)).not.toContain("once")
    expect(cadences("one_off").map(({ value }) => value)).toContain("once")
    expect(cadences().map(({ value }) => value)).toContain("once")
  })
})

describe("withPayments", () => {
  const credit = { ...newCredit(0), amount: "8" }

  it("gives credits once when there is no next payment", () => {
    expect(withPayments([credit], false)[0].renewal).toBe("once")
  })

  it("leaves them alone for a plan that repeats", () => {
    expect(withPayments([credit], true)).toEqual([credit])
  })
})

describe("includeLines", () => {
  const credits = [
    { ...newCredit(0), type: "room_hour", amount: "8", resourceTypeId: "meeting" },
    { ...newCredit(1), amount: "" },
  ]
  const options = [
    { value: "a", label: "Access day and night", benefit: { benefitKind: "entitlement" as const, benefitType: "access_24_7", config: {} } },
    { value: "b", label: "Wi-Fi", benefit: { benefitKind: "amenity" as const, benefitType: "wifi", config: {} } },
  ]

  it("names what people get, without credits that have no number yet", () => {
    expect(includeLines({ ticked: ["b"], credits }, options, [{ id: "meeting", name: "Meeting Room" }])).toEqual([
      "8 room hours with every payment (Meeting Room)",
      "Wi-Fi",
    ])
  })
})
