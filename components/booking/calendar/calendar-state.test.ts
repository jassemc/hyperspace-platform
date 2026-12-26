import { describe, expect, it } from "vitest"
import { calendarState, dayName, monthWeeks, stepDate, titleFor } from "./calendar-state"

const TODAY = "2026-12-27"

describe("calendarState", () => {
  it("opens on today's day view", () => {
    expect(calendarState({}, TODAY)).toMatchObject({ view: "day", date: TODAY })
  })

  it("reads the view and the date from the address", () => {
    expect(calendarState({ calendarView: "week", date: "2027-02-03", resourceId: "r1" }, TODAY)).toMatchObject({
      view: "week",
      date: "2027-02-03",
      resourceId: "r1",
    })
  })

  it("falls back when the address makes no sense", () => {
    expect(calendarState({ calendarView: "year", date: "soon" }, TODAY)).toMatchObject({ view: "day", date: TODAY })
    expect(calendarState({ date: "2026-02-31" }, TODAY).date).toBe(TODAY)
  })
})

describe("titleFor", () => {
  it("names the day, the week and the month", () => {
    expect(titleFor("day", "2026-12-28", TODAY)).toBe("Monday 28 December")
    expect(titleFor("week", "2026-12-23", TODAY)).toBe("21 to 27 December")
    expect(titleFor("month", "2026-12-23", TODAY)).toBe("December 2026")
  })

  it("names both months of a week that crosses them, and another year", () => {
    expect(titleFor("week", "2026-12-30", TODAY)).toBe("28 December to 3 January")
    expect(titleFor("day", "2027-01-04", TODAY)).toBe("Monday 4 January 2027")
    expect(titleFor("week", "2027-01-06", TODAY)).toBe("4 to 10 January 2027")
  })
})

describe("stepDate", () => {
  it("moves by the length of the view", () => {
    expect(stepDate("day", "2026-12-31", 1)).toBe("2027-01-01")
    expect(stepDate("week", "2026-12-31", -1)).toBe("2026-12-24")
    expect(stepDate("month", "2027-01-31", 1)).toBe("2027-02-28")
  })
})

describe("monthWeeks", () => {
  it("lays the month out from Monday, with gaps before and after", () => {
    const weeks = monthWeeks("2026-12-15")
    expect(weeks).toHaveLength(5)
    expect(weeks[0].slice(0, 2)).toEqual([null, "2026-12-01"])
    expect(weeks[4].slice(3)).toEqual(["2026-12-31", null, null, null])
  })
})

describe("dayName", () => {
  it("is the same day in every reader's zone", () => {
    expect(dayName("2026-12-28", { weekday: "short", day: "numeric" })).toBe("Mon 28")
  })
})
