import { describe, expect, it } from "vitest"
import { visitInstant, visitProblem } from "./visit-window"

const NOW = "2026-12-26T10:30"

describe("visitProblem", () => {
  it("accepts a visit that is over and one that goes on", () => {
    expect(visitProblem({ from: "2026-12-26T09:00", to: "2026-12-26T10:00" }, NOW)).toBeNull()
    expect(visitProblem({ from: "2026-12-26T09:00", to: "" }, NOW)).toBeNull()
  })
  it("refuses an end at or before the start", () => {
    expect(visitProblem({ from: "2026-12-26T09:00", to: "2026-12-26T09:00" }, NOW)?.to).toBeTruthy()
  })
  it("refuses a start in the future", () => {
    expect(visitProblem({ from: "2026-12-26T10:31", to: "" }, NOW)?.from).toBeTruthy()
  })
})

describe("visitInstant", () => {
  it("reads the time at the location, not where the browser is", () => {
    expect(visitInstant("2026-12-26T09:00", "Africa/Tunis")).toBe("2026-12-26T08:00:00.000Z")
  })
  it("keeps an empty end empty", () => {
    expect(visitInstant("", "Africa/Tunis")).toBe("")
  })
})
