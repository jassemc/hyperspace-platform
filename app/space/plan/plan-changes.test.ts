import { describe, expect, it } from "vitest"
import { termsOf, withoutUnchangedTerms } from "./plan-changes"

const access = { benefitKind: "entitlement" as const, benefitType: "access_24_7", amount: null, renewal: null, config: {} }
const halfDays = { benefitKind: "credit" as const, benefitType: "half_day", amount: 20, renewal: "per_cycle" as const, config: {} }
const plan = { kind: "recurring" as const, cycleMonths: 1, priceHt: 160, vatRate: 19, deposit: 0, setupFee: 0, extras: [{ id: "a" }, { id: "b" }], benefits: [access, halfDays] }
const before = termsOf(plan)

describe("withoutUnchangedTerms", () => {
  it("sends no terms when only the words changed, so the plan is not replaced", () => {
    const fields = { name: "New name", kind: "recurring" as const, cycleMonths: 1, priceHt: 160, vatRate: 19, deposit: 0, setupFee: 0, extraIds: ["b", "a"] }
    expect(withoutUnchangedTerms(fields, before)).toEqual({ name: "New name" })
  })

  it("keeps the terms that did change", () => {
    const fields = { kind: "recurring" as const, cycleMonths: 1, priceHt: 170, vatRate: 19, deposit: 0, setupFee: 0, extraIds: ["a"] }
    expect(withoutUnchangedTerms(fields, before)).toEqual({ priceHt: 170, extraIds: ["a"] })
  })

  it("sends what the plan includes only when it is something else", () => {
    const posted = [halfDays, { benefitKind: "entitlement" as const, benefitType: "access_24_7", config: {} }]
    expect(withoutUnchangedTerms({ benefits: posted }, before)).toEqual({})
    const more = [{ ...halfDays, amount: 21 }, posted[1]]
    expect(withoutUnchangedTerms({ benefits: more }, before)).toEqual({ benefits: more })
  })

  it("sees a one-time plan without a cycle as unchanged", () => {
    const once = termsOf({ ...plan, kind: "one_off", cycleMonths: null })
    expect(withoutUnchangedTerms({ kind: "one_off" as const, cycleMonths: undefined }, once)).toEqual({ })
  })
})
