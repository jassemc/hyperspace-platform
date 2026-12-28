import { describe, expect, it } from "vitest"
import { planCode, stopSellingWords } from "./plan-words"

describe("planCode", () => {
  it("shows the code a plan was sold under, without what the API adds once it is no longer sold", () => {
    expect(planCode("FT_PLUS")).toBe("FT_PLUS")
    expect(planCode("FT_PLUS__archived_46b6a51c-0000-4000-8000-000000000001")).toBe("FT_PLUS")
    expect(planCode(null)).toBeNull()
  })
})

describe("stopSellingWords", () => {
  it("says what happens to those who have it", () => {
    expect(stopSellingWords(0)).toMatch(/^Nobody has it now\./)
    expect(stopSellingWords(1)).toMatch(/^The membership on it goes on as before\./)
    expect(stopSellingWords(3)).toMatch(/^The 3 memberships on it go on as before\./)
  })
})
