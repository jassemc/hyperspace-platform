import { describe, expect, it } from "vitest"
import { assignmentState, canChangeAssignment } from "./assignment-state"

const today = "2026-12-27"

describe("assignmentState", () => {
  it.each([
    ["2026-12-01", null, "now"],
    ["2026-12-27", null, "now"],
    ["2026-12-01", "2026-12-28", "now"],
    // The end is the first day without the room.
    ["2026-12-01", "2026-12-27", "over"],
    ["2027-01-01", null, "later"],
  ] as const)("from %s to %s is %s", (startsAt, endsAt, state) => {
    expect(assignmentState({ startsAt, endsAt }, today)).toBe(state)
  })
})

describe("canChangeAssignment", () => {
  it("is for a room given without an end, which is all the API lets go of", () => {
    expect(canChangeAssignment({ endsAt: null })).toBe(true)
    expect(canChangeAssignment({ endsAt: "2027-01-30" })).toBe(false)
  })
})
