import { describe, expect, it } from "vitest"
import { paidAfter, recurringNow, recurringShare, shareText, sourceName } from "./money"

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

describe("shareText", () => {
  it("writes whole percentages, and a dash when there is nothing to share", () => {
    expect(shareText(1, 3)).toBe("33%")
    expect(shareText(5, 0)).toBe("–")
  })
})

describe("recurringNow", () => {
  it("says the amount a month and how many memberships bring it", () => {
    expect(recurringNow(6150, 27)).toBe("Recurring income now: 6,150 TND HT a month, from 27 memberships")
    expect(recurringNow(200, 1)).toBe("Recurring income now: 200 TND HT a month, from 1 membership")
  })
})

describe("paidAfter", () => {
  it.each([
    [12.4, 38, "Paid after 12 days on average (38 invoices)"],
    [1.2, 1, "Paid after 1 day on average (1 invoice)"],
    [0, 2, "Paid after 0 days on average (2 invoices)"],
    [null, 0, "No invoice was fully paid in the last six months."],
  ])("writes %s days over %d", (days, invoices, text) => expect(paidAfter(days, invoices)).toBe(text))
})
