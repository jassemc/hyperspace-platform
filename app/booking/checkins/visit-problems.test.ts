import { describe, expect, it } from "vitest"
import { basisOf, changedTimes, VISIT_PROBLEMS } from "./visit-problems"

describe("what a refused correction means", () => {
  it("has a sentence for each refusal", () => {
    expect(VISIT_PROBLEMS.checkin_other_day).toBe("The arrival can only be moved within the same day. For another day, delete the visit and enter it again.")
    for (const type of ["checkin_in_future", "checkin_not_found", "already_checked_out", "checkin_still_open", "checkout_before_checkin", "checkout_in_future"]) {
      expect(VISIT_PROBLEMS[type]).toMatch(/\.$/)
    }
  })
})

describe("the times sent", () => {
  const was = { from: "2026-07-13T09:07", to: "2026-07-13T12:00" }

  it("are only those that changed, so the seconds of the other one stay", () => {
    expect(changedTimes(was, was)).toEqual({})
    expect(changedTimes(was, { ...was, from: "2026-07-13T10:00" })).toEqual({ from: "2026-07-13T10:00" })
    expect(changedTimes(was, { ...was, to: "2026-07-13T13:00" })).toEqual({ to: "2026-07-13T13:00" })
  })
})

describe("what covers the visit of the other person", () => {
  it("starts as it was: free stays free, the rest goes by their plan", () => {
    expect(basisOf("visitor")).toBe("visitor")
    expect(basisOf("trial")).toBe("trial")
    expect(basisOf("half_day_credit")).toBe("plan")
    expect(basisOf("access_24_7")).toBe("plan")
  })
})
