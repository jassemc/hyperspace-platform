import { expect, it } from "vitest"
import { runs } from "./membership-dates"

it("says how long a membership runs", () => {
  expect(runs("2026-12-26", "")).toBe("26 Dec 2026 until cancelled")
  expect(runs("2026-12-26", "2027-01-31")).toBe("26 Dec 2026 to 31 Jan 2027")
  expect(runs("", "")).toBe("")
})
