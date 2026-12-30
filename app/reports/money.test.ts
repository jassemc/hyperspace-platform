import { describe, expect, it } from "vitest"
import { paidAfter, recurringShare, sourceName, sumIncome, sumLate, sumReceived } from "./money"

describe("sourceName", () => {
  it.each([
    ["booking", "Room bookings"],
    ["store", "Store sales"],
    ["one_off", "One-off charges"],
    ["setup_fee", "Setup fees"],
    ["Full time", "Full time"],
    ["constructor", "constructor"],
  ])("names %s", (bucket, name) => expect(sourceName(bucket)).toBe(name))
})

describe("recurringShare", () => {
  it.each([
    [600, 200, "75%"],
    [0, 0, "–"],
    [0, 50, "0%"],
    [50, 0, "100%"],
  ])("shares %d of %d", (recurring, oneOff, text) => expect(recurringShare(recurring, oneOff)).toBe(text))

  it("stays between 0% and 100% when more was given back than charged", () => {
    expect(recurringShare(600, -100)).toBe("100%")
    expect(recurringShare(-20, 100)).toBe("0%")
    expect(recurringShare(-20, -10)).toBe("–")
  })
})

describe("paidAfter", () => {
  it.each([
    [12.4, "12 days on average"],
    [1.2, "1 day on average"],
    [0, "0 days on average"],
    [null, null],
  ])("writes %s days", (days, text) => expect(paidAfter(days)).toBe(text))
})

describe("the sums of a period", () => {
  it("are zero without months", () => {
    expect(sumReceived([])).toBe(0)
    expect(sumIncome([])).toEqual({ recurringHt: 0, oneOffHt: 0, totalHt: 0 })
    expect(sumLate([])).toEqual({ count: 0, owedTtc: 0 })
  })

  it("add to the millime, without the noise of floating point", () => {
    expect(sumReceived([{ receivedTtc: 0.1 }, { receivedTtc: 0.2 }])).toBe(0.3)
    expect(sumReceived([{ receivedTtc: 0.001 }, { receivedTtc: 0.002 }, { receivedTtc: 1200.125 }])).toBe(1200.128)
    expect(sumIncome([{ recurringHt: 0.1, oneOffHt: 0.7 }, { recurringHt: 0.2, oneOffHt: 0.1 }])).toEqual({
      recurringHt: 0.3, oneOffHt: 0.8, totalHt: 1.1,
    })
    expect(sumLate([{ count: 1, owedTtc: 0.1 }, { count: 2, owedTtc: 0.2 }])).toEqual({ count: 3, owedTtc: 0.3 })
  })

  it("take off a month with more given back than paid", () => {
    expect(sumReceived([{ receivedTtc: 100 }, { receivedTtc: -30 }])).toBe(70)
    expect(sumIncome([{ recurringHt: 100, oneOffHt: -30 }]).totalHt).toBe(70)
  })
})
