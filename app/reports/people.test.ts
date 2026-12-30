import { describe, expect, it } from "vitest"
import { duration, firstContact, sumMovement, sumOpportunities, sumPasses, timeToWon } from "./people"

describe("duration", () => {
  it.each([
    [0.5, "30 minutes"],
    [0.99, "59 minutes"],
    [1, "1 hour"],
    [5, "5 hours"],
    [23.4, "23 hours"],
    [23.7, "1 day"],
    [30, "1 day"],
    [216, "9 days"],
    [null, "–"],
  ])("writes %s", (hours, text) => expect(duration(hours)).toBe(text))

  it("never writes 60 minutes", () => expect(duration(0.995)).toBe("1 hour"))
})

describe("firstContact", () => {
  it.each([
    [5.2, 23, "5 hours", "on average, over 23 opportunities, counted since this was added"],
    [1, 1, "1 hour", "on average, over 1 opportunity, counted since this was added"],
    [null, 0, "–", "none has been answered since this was added"],
  ])("writes %s hours over %d", (hours, counted, value, note) =>
    expect(firstContact(hours, counted)).toEqual({ label: "First contact after", value, note }),
  )
})

describe("timeToWon", () => {
  it.each([
    [8.8, 12, "9 days", "on average, over 12 opportunities"],
    [0.5, 1, "12 hours", "on average, over 1 opportunity"],
    [null, 0, "–", "none has been won yet"],
  ])("writes %s days over %d", (days, counted, value, note) =>
    expect(timeToWon(days, counted)).toEqual({ label: "Won after", value, note }),
  )
})

describe("the figures of a period", () => {
  it("adds up memberships started and ended, and what is left", () => {
    expect(sumMovement([{ started: 5, ended: 2 }, { started: 1, ended: 6 }])).toEqual({ started: 6, ended: 8, net: -2 })
    expect(sumMovement([])).toEqual({ started: 0, ended: 0, net: 0 })
  })

  it("adds up opportunities", () => {
    expect(sumOpportunities([{ arrived: 5, won: 2, lost: 1 }, { arrived: 3, won: 0, lost: 2 }])).toEqual({ arrived: 8, won: 2, lost: 3 })
  })

  it("adds up day passes to the millime", () => {
    expect(sumPasses([{ sold: 14, paid: 11, incomeHt: 0.1 }, { sold: 2, paid: 0, incomeHt: 0.2 }])).toEqual({ sold: 16, paid: 11, incomeHt: 0.3 })
  })
})
