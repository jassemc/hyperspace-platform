import { expect, it } from "vitest"
import { formReasonGap, lostReasonGap } from "./lost-reason"

it("asks why until something is said", () => {
  expect(lostReasonGap("")).toBe("Say why the opportunity is lost.")
  expect(lostReasonGap("  ")).toBe("Say why the opportunity is lost.")
  expect(lostReasonGap("Too far")).toBeNull()
})

it("asks in the form only for one that becomes lost, or had a reason", () => {
  const missing = "Say why the opportunity is lost."
  expect(formReasonGap("lost", "", undefined)).toBe(missing)
  expect(formReasonGap("lost", "", { stage: "new", lostReason: null })).toBe(missing)
  expect(formReasonGap("lost", "", { stage: "lost", lostReason: "Too far" })).toBe(missing)
  expect(formReasonGap("lost", "", { stage: "lost", lostReason: null })).toBeNull()
  expect(formReasonGap("new", "", undefined)).toBeNull()
})
