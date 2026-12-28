import { describe, expect, it } from "vitest"
import { assignmentChanges, assignmentState } from "./assignment-state"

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

describe("assignmentChanges", () => {
  const changes = (startsAt: string, endsAt: string | null) => assignmentChanges({ startsAt, endsAt }, today)

  it("moves or gives back a room from the day after it began", () => {
    expect(changes("2026-12-01", null)).toEqual({
      move: { min: "2026-12-02" },
      giveBack: { min: "2026-12-02" },
      remove: false,
    })
  })

  it("stays inside a planned end: both on the day before at the latest", () => {
    expect(changes("2026-12-01", "2027-01-31")).toEqual({
      move: { min: "2026-12-02", max: "2027-01-30" },
      giveBack: { min: "2026-12-02", max: "2027-01-30" },
      remove: false,
    })
  })

  it("removes one that starts later, and moves it from its first day", () => {
    expect(changes("2027-01-10", "2027-01-20")).toEqual({
      move: { min: "2027-01-10", max: "2027-01-19" },
      giveBack: { min: "2027-01-11", max: "2027-01-19" },
      remove: true,
    })
  })

  it("leaves out what no day is left for", () => {
    expect(changes("2027-01-10", "2027-01-11")).toEqual({
      move: { min: "2027-01-10", max: "2027-01-10" },
      giveBack: null,
      remove: true,
    })
  })

  it("removes one on its first day, when giving it back could not free it before tomorrow", () => {
    expect(changes("2026-12-27", null)).toEqual({ move: { min: "2026-12-28" }, giveBack: null, remove: true })
    expect(changes("2026-12-27", "2026-12-28")).toEqual({ move: null, giveBack: null, remove: true })
  })

  it("gives back at once from the second day", () => {
    expect(changes("2026-12-26", "2026-12-28")).toEqual({
      move: { min: "2026-12-27", max: "2026-12-27" },
      giveBack: { min: "2026-12-27", max: "2026-12-27" },
      remove: false,
    })
  })

  it("has nothing for one that is over", () => {
    expect(changes("2026-12-01", "2026-12-27")).toBeNull()
  })
})
