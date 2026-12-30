import { describe, expect, it } from "vitest"
import {
  paymentPeriodOf,
  paymentPeriodQuery,
  paymentPeriodText,
  recorderName,
  signedAmount,
  totalFigures,
} from "./payment-values"

const today = "2026-12-30"
const onlyToday = { from: today, to: today }

describe("paymentPeriodOf", () => {
  it("is today when the address names no days, or days that make no sense", () => {
    expect(paymentPeriodOf({}, today)).toEqual(onlyToday)
    expect(paymentPeriodOf({ from: "2026-12-31", to: "2026-12-01" }, today)).toEqual(onlyToday)
    expect(paymentPeriodOf({ from: "soon", to: today }, today)).toEqual(onlyToday)
  })

  it("reads a first and a last day, or a month", () => {
    expect(paymentPeriodOf({ from: "2026-12-01", to: "2026-12-05" }, today)).toEqual({ from: "2026-12-01", to: "2026-12-05" })
    expect(paymentPeriodOf({ month: "2026-11" }, today)).toEqual({ from: "2026-11-01", to: "2026-11-30" })
    expect(paymentPeriodOf({ month: "2026-12" }, today)).toEqual({ from: "2026-12-01", to: today })
  })
})

describe("paymentPeriodQuery", () => {
  it("says nothing for today, so a saved link always opens the day it is", () => {
    expect(paymentPeriodQuery(onlyToday, today)).toEqual({})
  })

  it("names a month, this one too, and any other days by first and last", () => {
    expect(paymentPeriodQuery({ from: "2026-12-01", to: today }, today)).toEqual({ month: "2026-12" })
    expect(paymentPeriodQuery({ from: "2026-11-01", to: "2026-11-30" }, today)).toEqual({ month: "2026-11" })
    expect(paymentPeriodQuery({ from: "2026-12-29", to: "2026-12-29" }, today)).toEqual({ from: "2026-12-29", to: "2026-12-29" })
  })

  it.each([onlyToday, { from: "2026-12-01", to: today }, { from: "2026-11-01", to: "2026-11-30" }, { from: "2026-12-24", to: today }])(
    "is read back as the same days: %j",
    (range) => expect(paymentPeriodOf(paymentPeriodQuery(range, today), today)).toEqual(range),
  )

  it("still opens the first day of a month as that day", () => {
    const first = { from: "2027-01-01", to: "2027-01-01" }
    expect(paymentPeriodQuery(first, "2027-01-01")).toEqual({})
    expect(paymentPeriodOf({}, "2027-01-01")).toEqual(first)
  })
})

describe("paymentPeriodText", () => {
  it("names today, a month, or the days", () => {
    expect(paymentPeriodText(onlyToday, today)).toEqual({ name: "Today", when: "today" })
    expect(paymentPeriodText({ from: "2026-11-01", to: "2026-11-30" }, today)).toEqual({ name: "November 2026", when: "in November 2026" })
    expect(paymentPeriodText({ from: "2026-12-24", to: "2026-12-29" }, today)).toEqual({
      name: "24 Dec to 29 Dec 2026",
      when: "from 24 Dec to 29 Dec 2026",
    })
    expect(paymentPeriodText({ from: "2026-12-29", to: "2026-12-29" }, today)).toEqual({ name: "29 Dec 2026", when: "on 29 Dec 2026" })
  })
})

describe("signedAmount", () => {
  it("shows money given back as a negative amount", () => {
    expect(signedAmount({ kind: "payment", amount: 120 })).toBe(120)
    expect(signedAmount({ kind: "refund", amount: 120 })).toBe(-120)
  })
})

describe("recorderName", () => {
  it("is the part of the email before the @, or nothing", () => {
    expect(recorderName({ id: "u1", email: "staff@hscowork.com" })).toBe("staff")
    expect(recorderName({ id: "u1", email: null })).toBeNull()
    expect(recorderName(null)).toBeNull()
  })
})

describe("totalFigures", () => {
  const none = { cash: 0, virement: 0, card: 0, check: 0, withholding: 0, refunded: 0, received: 0 }

  it("lists only the ways money came in", () => {
    expect(totalFigures({ ...none, cash: 300, virement: 1500, received: 1800 })).toEqual({
      received: 1800,
      methods: [
        { label: "Cash", amount: 300 },
        { label: "Bank transfer", amount: 1500 },
      ],
      refunded: null,
      withheld: null,
    })
  })

  it("keeps a way that gave back more than it took, and names refunds and tax withheld apart", () => {
    expect(totalFigures({ ...none, cash: -50, withholding: 30, refunded: 50, received: -50 })).toEqual({
      received: -50,
      methods: [{ label: "Cash", amount: -50 }],
      refunded: 50,
      withheld: 30,
    })
  })

  it("is only the main figure when nothing was paid", () => {
    expect(totalFigures(none)).toEqual({ received: 0, methods: [], refunded: null, withheld: null })
  })
})
