import { describe, expect, it } from "vitest"
import { namedPeriods, periodOf } from "./period"

describe("namedPeriods", () => {
  it("knows the months around a new year, whole", () => {
    expect(namedPeriods("2027-01-15")).toEqual([
      { label: "This month", from: "2027-01-01", to: "2027-01-31" },
      { label: "Last month", from: "2026-12-01", to: "2026-12-31" },
      { label: "This year", from: "2027-01-01", to: "2027-12-31" },
      { label: "Last year", from: "2026-01-01", to: "2026-12-31" },
    ])
  })

  it("knows how long February is", () => {
    expect(namedPeriods("2028-03-31")[1]).toMatchObject({ from: "2028-02-01", to: "2028-02-29" })
  })
})

describe("periodOf", () => {
  const thisYear = { from: "2026-01-01", to: "2026-12-31" }

  it("takes the period in the address", () => {
    expect(periodOf("2026-03-01", "2026-03-31", "2026-12-28")).toEqual({ from: "2026-03-01", to: "2026-03-31" })
  })

  it.each([
    [undefined, undefined],
    ["2026-03-01", undefined],
    ["2026-02-30", "2026-03-31"],
    ["2026-04-01", "2026-03-31"],
    ["yesterday", "2026-03-31"],
  ])("shows this year for %s to %s", (from, to) => {
    expect(periodOf(from, to, "2026-12-28")).toEqual(thisYear)
  })
})
