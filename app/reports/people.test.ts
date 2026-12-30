import { describe, expect, it } from "vitest"
import { duration, firstContactAfter, net, wonAfter, wonShare } from "./people"

describe("net", () => {
  it.each([
    [5, 2, "+3"],
    [2, 2, "0"],
    [1, 3, "−2"],
  ])("nets %d and %d", (started, ended, text) => expect(net(started, ended)).toBe(text))
})

describe("wonShare", () => {
  it.each([
    [6, 19, "32%"],
    [0, 4, "0%"],
    [0, 0, "–"],
  ])("shares %d of %d", (won, arrived, text) => expect(wonShare(won, arrived)).toBe(text))
})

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

describe("firstContactAfter", () => {
  it.each([
    [5.2, 23, "First contact after 5 hours on average (23 opportunities, counted since this was added)"],
    [1, 1, "First contact after 1 hour on average (1 opportunity, counted since this was added)"],
    [null, 0, "No opportunity has been answered since this was added."],
  ])("writes %s hours over %d", (hours, counted, text) => expect(firstContactAfter(hours, counted)).toBe(text))
})

describe("wonAfter", () => {
  it.each([
    [8.8, 12, "Won after 9 days on average (12 opportunities)"],
    [0.5, 1, "Won after 12 hours on average (1 opportunity)"],
    [null, 0, "No opportunity of the last six months has been won."],
  ])("writes %s days over %d", (days, counted, text) => expect(wonAfter(days, counted)).toBe(text))
})
