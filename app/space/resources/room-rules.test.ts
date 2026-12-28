import { describe, expect, it } from "vitest"
import { rulesProblem } from "./room-rules"

describe("rulesProblem", () => {
  it.each([
    ["60", "480", false],
    ["60", "60", false],
    ["120", "60", true],
    ["120", "", false],
    ["", "30", false],
    // Compared as numbers: as text "90" comes after "120".
    ["90", "120", false],
  ])("shortest %s and longest %s", (shortest, longest, wrong) => {
    expect(rulesProblem({ shortest, longest, cancel: "0" }) !== null).toBe(wrong)
  })
})
