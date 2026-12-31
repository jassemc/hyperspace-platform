import { describe, expect, it } from "vitest"
import type { OccupancyBucketDto } from "@/lib/service/HsService"
import { readPeriod } from "./report-period"
import { allSeatsTaken, hours, occupancyBy, shade, spaceRange, usedShare } from "./space"

const used = (figures: object) => ({ paidHours: 0, creditHours: 0, freeHours: 0, bookableHours: 120, ...figures })
const openSpace = (figures: object = {}) => ({
  seats: 9, daysAtAllSeats: 4, openDaysCounted: 30, busiestWeekday: "tue" as const, ...figures,
})

it.each([[0, 9, 0], [1, 9, 1], [2.25, 9, 1], [4.5, 9, 2], [6.8, 9, 3], [8.9, 9, 3], [9, 9, 4], [12, 9, 4], [3, 0, 0]])(
  "shades %d of %d seats", (avg, seats, step) => expect(shade(avg, seats)).toBe(step))

describe("the share of bookable hours", () => {
  it("counts paid, credit and free hours together", () => {
    expect(usedShare(used({ paidHours: 20, creditHours: 6, freeHours: 4 }))).toBe("25%")
  })

  it("is a dash when nothing could be booked", () => {
    expect(usedShare(used({ paidHours: 3, bookableHours: 0 }))).toBe("–")
  })

  it("stops at 100%, as a room can be booked for days before it was created", () => {
    expect(usedShare(used({ paidHours: 150 }))).toBe("100%")
  })
})

it("writes hours without float noise", () => {
  expect(hours(0.1 + 0.2)).toBe("0.3")
  expect(hours(41.5)).toBe("41.5")
})

describe("the days with every seat taken", () => {
  it("names the busiest weekday", () => {
    expect(allSeatsTaken(openSpace())).toBe("Reached all 9 seats on 4 of the 30 open days counted. Busiest: Tuesday.")
  })

  it("reads well with one seat", () => {
    expect(allSeatsTaken(openSpace({ seats: 1 }))).toBe(
      "Reached the 1 seat on 4 of the 30 open days counted. Busiest: Tuesday.",
    )
  })

  it("leaves the weekday out when nobody came", () => {
    expect(allSeatsTaken(openSpace({ daysAtAllSeats: 0, busiestWeekday: null }))).toBe(
      "Reached all 9 seats on 0 of the 30 open days counted.",
    )
  })

  it("says so when no day of the period was open", () => {
    expect(allSeatsTaken(openSpace({ daysAtAllSeats: 0, openDaysCounted: 0, busiestWeekday: null }))).toBe(
      "There is no open day to count in this period.",
    )
  })

  it("says so when there are no hot desks", () => {
    expect(allSeatsTaken(openSpace({ seats: 0, daysAtAllSeats: 0 }))).toBe(
      "There are no hot desks, so no hour can be full. Busiest: Tuesday.",
    )
  })
})

describe("the days counted", () => {
  it("stop at yesterday while the last month is running", () => {
    expect(spaceRange(readPeriod("2026-09", "2026-10", "2026-10-15"), "2026-10-15")).toEqual({ from: "2026-09-01", to: "2026-10-14" })
  })

  it("stop at the end of last month on the first of a month", () => {
    expect(spaceRange(readPeriod("2026-09", "2026-10", "2026-10-01"), "2026-10-01")).toEqual({ from: "2026-09-01", to: "2026-09-30" })
  })

  it("are all of them once the period is over", () => {
    expect(spaceRange(readPeriod("2025-01", "2025-12", "2026-01-01"), "2026-01-01")).toEqual({ from: "2025-01-01", to: "2025-12-31" })
  })

  it("are none on the first day of the only month", () => {
    expect(spaceRange(readPeriod("2026-10", "2026-10", "2026-10-01"), "2026-10-01")).toBeNull()
  })
})

describe("the people in the space by month", () => {
  const bucket = (day: string, concurrent: number, totalCheckins?: number, capacity = 10): OccupancyBucketDto => ({
    bucket: `${day}T00:00:00.000Z`, concurrent, capacity, occupancyRate: 0, totalCheckins,
  })

  it("adds up the check-ins and picks the day with the most people at once", () => {
    const rows = occupancyBy(
      [bucket("2026-08-31", 2, 9), bucket("2026-09-01", 4, 20), bucket("2026-09-02", 6, 7), bucket("2026-09-30", 6, 8)],
      ["2026-08", "2026-09"],
    )
    expect(rows).toEqual([
      { month: "2026-08", checkins: 9, busiestDay: "2026-08-31", mostAtOnce: 2, share: 0.2 },
      { month: "2026-09", checkins: 35, busiestDay: "2026-09-02", mostAtOnce: 6, share: 0.6 },
    ])
  })

  it("gives a month without days, or without people, zeros and no busiest day", () => {
    expect(occupancyBy([bucket("2026-09-01", 0)], ["2026-08", "2026-09"])).toEqual([
      { month: "2026-08", checkins: 0, busiestDay: null, mostAtOnce: 0, share: null },
      { month: "2026-09", checkins: 0, busiestDay: null, mostAtOnce: 0, share: 0 },
    ])
  })

  it("gives a row for each day when it is asked for days", () => {
    expect(occupancyBy([bucket("2026-09-02", 6, 7)], ["2026-09-01", "2026-09-02"])).toEqual([
      { month: "2026-09-01", checkins: 0, busiestDay: null, mostAtOnce: 0, share: null },
      { month: "2026-09-02", checkins: 7, busiestDay: "2026-09-02", mostAtOnce: 6, share: 0.6 },
    ])
  })

  it("has no share without hot desks, and never more than all of them", () => {
    const shareOf = (capacity: number) => occupancyBy([bucket("2026-09-01", 12, 12, capacity)], ["2026-09"])[0].share
    expect(shareOf(0)).toBeNull()
    expect(shareOf(9)).toBe(1)
  })
})
