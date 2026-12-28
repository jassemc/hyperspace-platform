import { describe, expect, it } from "vitest"
import { discountState, validity } from "./discount-meta"

const today = "2027-01-10"
const active = { status: "active" as const, validFrom: null, validUntil: null }

describe("discountState", () => {
  it("counts the first and the last day in", () => {
    expect(discountState({ ...active, validFrom: today, validUntil: today }, today)).toBe("Can be used")
    expect(discountState(active, today)).toBe("Can be used")
  })
  it("says why a code does not work", () => {
    expect(discountState({ ...active, validFrom: "2027-01-11" }, today)).toBe("Not started")
    expect(discountState({ ...active, validUntil: "2027-01-09" }, today)).toBe("Ended")
    expect(discountState({ ...active, status: "archived", validUntil: "2027-01-09" }, today)).toBe("Archived")
  })
})

it("says when it can be used", () => {
  expect(validity(active)).toBe("Always")
  expect(validity({ validFrom: "2027-01-11", validUntil: "2027-02-01" })).toBe("11 Jan 2027 to 1 Feb 2027")
  expect(validity({ validFrom: null, validUntil: "2027-02-01" })).toBe("Until 1 Feb 2027")
})
