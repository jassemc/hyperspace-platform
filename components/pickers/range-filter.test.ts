import { describe, expect, it } from "vitest"
import { lastDays, toDays, toInstants, rangeText } from "./range-filter"

const TUNIS = "Africa/Tunis"

describe("the days of a date filter", () => {
  it("sends the first moment of the first day, and the first one after the last day", () => {
    expect(toInstants({ from: "2026-12-01", to: "2026-12-07" }, TUNIS)).toEqual({
      fromIso: "2026-11-30T23:00:00.000Z",
      toIso: "2026-12-07T23:00:00.000Z",
    })
  })

  it("takes a first day alone as that one day", () => {
    expect(toInstants({ from: "2026-12-01", to: null }, TUNIS)).toEqual(toInstants({ from: "2026-12-01", to: "2026-12-01" }, TUNIS))
  })

  it("reads back the same last day, not the one after it", () => {
    const { fromIso, toIso } = toInstants({ from: "2026-12-01", to: "2026-12-07" }, TUNIS)
    expect(toDays(fromIso, toIso, TUNIS)).toEqual({ from: "2026-12-01", to: "2026-12-07" })
  })

  it("keeps each day whole when the clocks change", () => {
    expect(toInstants({ from: "2026-03-29", to: "2026-03-29" }, "Europe/Berlin")).toEqual({
      fromIso: "2026-03-28T23:00:00.000Z",
      toIso: "2026-03-29T22:00:00.000Z",
    })
  })

  it("counts back from today, today included", () => {
    expect(lastDays(0, "2026-12-28")).toEqual({ from: "2026-12-28", to: "2026-12-28" })
    expect(lastDays(7, "2026-12-28")).toEqual({ from: "2026-12-21", to: "2026-12-28" })
  })

  it("says the days in words, open ends of an old link too", () => {
    expect(rangeText({ from: "2026-12-01", to: "2026-12-07" })).toBe("1 Dec 2026 to 7 Dec 2026")
    expect(rangeText({ from: "2026-12-01", to: "2026-12-01" })).toBe("1 Dec 2026")
    expect(rangeText({ from: "2026-12-01", to: "" })).toBe("From 1 Dec 2026")
    expect(rangeText({ from: "", to: "2026-12-07" })).toBe("Until 7 Dec 2026")
    expect(rangeText({ from: "", to: "" })).toBe("")
  })
})
