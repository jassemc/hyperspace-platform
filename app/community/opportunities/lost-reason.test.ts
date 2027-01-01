import { expect, it } from "vitest"
import { lostReasonGap } from "./lost-reason"

it("asks why until something is said", () => {
  expect(lostReasonGap("")).toBe("Say why the opportunity is lost.")
  expect(lostReasonGap("  ")).toBe("Say why the opportunity is lost.")
  expect(lostReasonGap("Too far")).toBeNull()
})
