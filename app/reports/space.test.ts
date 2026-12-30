import { describe, expect, it } from "vitest"
import { allSeatsTaken, hours, shade, usedShare } from "./space"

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

  it("is written as it is above 100%", () => {
    expect(usedShare(used({ paidHours: 150 }))).toBe("125%")
  })
})

it("writes hours without float noise", () => {
  expect(hours(0.1 + 0.2)).toBe("0.3")
  expect(hours(41.5)).toBe("41.5")
})

describe("the days with every seat taken", () => {
  it("names the busiest weekday", () => {
    expect(allSeatsTaken(openSpace())).toBe("Reached all 9 seats on 4 of the last 30 open days. Busiest: Tuesday.")
  })

  it("reads well with one seat", () => {
    expect(allSeatsTaken(openSpace({ seats: 1 }))).toBe(
      "Reached the 1 seat on 4 of the last 30 open days. Busiest: Tuesday.",
    )
  })

  it("leaves the weekday out when nobody came", () => {
    expect(allSeatsTaken(openSpace({ daysAtAllSeats: 0, busiestWeekday: null }))).toBe(
      "Reached all 9 seats on 0 of the last 30 open days.",
    )
  })

  it("says so before the first open day", () => {
    expect(allSeatsTaken(openSpace({ daysAtAllSeats: 0, openDaysCounted: 0, busiestWeekday: null }))).toBe(
      "There is no open day to count yet.",
    )
  })

  it("says so when there are no hot desks", () => {
    expect(allSeatsTaken(openSpace({ seats: 0, daysAtAllSeats: 0 }))).toBe(
      "There are no hot desks, so no hour can be full. Busiest: Tuesday.",
    )
  })
})
