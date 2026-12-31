import { describe, expect, it } from "vitest"
import { passDays, passesHref } from "./pass-days"

const YEAR = { from: "2026-01-01", to: "2026-12-31" }

describe("the days in the link of the day passes", () => {
  it("are a first and a last day, which can be the same", () => {
    expect(passDays(YEAR)).toEqual(YEAR)
    expect(passDays({ from: "2026-12-30", to: "2026-12-30" })).toEqual({ from: "2026-12-30", to: "2026-12-30" })
    expect(passDays({ from: ["2026-01-01", "x"], to: "2026-12-31" })).toEqual(YEAR)
  })

  it.each([
    ["none", {}],
    ["one alone", { from: "2026-01-01" }],
    ["an instant", { from: "2026-01-01T00:00:00Z", to: "2026-12-31" }],
    ["a month", { from: "2026-01", to: "2026-12" }],
    ["a day that does not exist", { from: "2026-02-30", to: "2026-12-31" }],
    ["the last one before the first", { from: "2026-12-31", to: "2026-01-01" }],
  ])("are ignored when there is %s", (_, params) => {
    expect(passDays(params)).toBeNull()
  })

  it("are written the way they are read", () => {
    expect(passesHref(YEAR)).toBe("/community/passes?from=2026-01-01&to=2026-12-31")
    expect(passDays(Object.fromEntries(new URL(passesHref(YEAR), "http://x").searchParams))).toEqual(YEAR)
  })
})
