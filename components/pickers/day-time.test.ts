import { describe, expect, it } from "vitest"
import { allowedTimes, everyMinutes, timeOn } from "./day-time"

const TIMES = everyMinutes(30)

describe("allowedTimes", () => {
  it("offers what is after the earliest moment, on its own day only", () => {
    expect(allowedTimes(TIMES, "2026-12-28", { after: "2026-12-28T22:30" })).toEqual(["23:00", "23:30"])
    expect(allowedTimes(TIMES, "2026-12-29", { after: "2026-12-28T22:30" })).toEqual(TIMES)
  })

  it("offers what is up to the latest moment, on its own day only", () => {
    expect(allowedTimes(TIMES, "2026-12-28", { until: "2026-12-28T01:00" })).toEqual(["00:00", "00:30", "01:00"])
    expect(allowedTimes(TIMES, "2026-12-27", { until: "2026-12-28T01:00" })).toEqual(TIMES)
  })

  it("offers every time until a day is chosen", () => {
    expect(allowedTimes(TIMES, "", { after: "2026-12-28T22:30" })).toEqual(TIMES)
  })
})

describe("timeOn, the time a newly chosen day gets", () => {
  it("keeps the time already chosen, off the half hour too", () => {
    expect(timeOn(TIMES, "2026-12-27", "14:37", { until: "2026-12-28T10:00" })).toBe("14:37")
  })

  it("replaces a time that day cannot have", () => {
    expect(timeOn(TIMES, "2026-12-28", "14:37", { until: "2026-12-28T10:10" })).toBe("09:00")
    expect(timeOn(TIMES, "2026-12-28", "", { until: "2026-12-28T08:10" })).toBe("08:00")
    expect(timeOn(TIMES, "2026-12-28", "09:00", { after: "2026-12-28T14:00" })).toBe("14:30")
  })

  it("starts at 09:00, or right after the earliest moment on its day", () => {
    expect(timeOn(TIMES, "2026-12-28", "")).toBe("09:00")
    expect(timeOn(TIMES, "2026-12-28", "", { after: "2026-12-28T07:00" })).toBe("07:30")
  })

  it("has nothing to offer after the last time of the day", () => {
    expect(timeOn(TIMES, "2026-12-28", "", { after: "2026-12-28T23:30" })).toBe("")
  })
})
