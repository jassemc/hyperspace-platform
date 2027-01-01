import { describe, expect, it } from "vitest"
import { formatExactTtc, formatHt, formatHtAsTtc, formatRelativeTime, formatSum, formatTtc, formatTtcAmount, nextDay } from "./format"

/**
 * #87 (O-01): "which website requests came in over the weekend" is the
 * Monday-morning question, and it could not be answered from any list.
 * This is the coarse reading that goes beside the absolute time.
 */
describe("formatRelativeTime", () => {
  const now = new Date("2026-09-14T10:00:00Z")
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString()

  const SECOND = 1000
  const MINUTE = 60 * SECOND
  const HOUR = 60 * MINUTE
  const DAY = 24 * HOUR

  it("collapses anything under a minute to 'just now'", () => {
    expect(formatRelativeTime(ago(5 * SECOND), now)).toBe("just now")
    expect(formatRelativeTime(ago(59 * SECOND), now)).toBe("just now")
  })

  it("counts minutes, then hours", () => {
    expect(formatRelativeTime(ago(2 * MINUTE), now)).toBe("2 min ago")
    expect(formatRelativeTime(ago(59 * MINUTE), now)).toBe("59 min ago")
    expect(formatRelativeTime(ago(2 * HOUR), now)).toBe("2 h ago")
    expect(formatRelativeTime(ago(23 * HOUR), now)).toBe("23 h ago")
  })

  it("names yesterday, then counts days — the weekend question", () => {
    expect(formatRelativeTime(ago(25 * HOUR), now)).toBe("yesterday")
    // Monday morning, looking back at Saturday.
    expect(formatRelativeTime(ago(2 * DAY), now)).toBe("2 d ago")
    expect(formatRelativeTime(ago(29 * DAY), now)).toBe("29 d ago")
  })

  it("falls back to months and years for old rows", () => {
    expect(formatRelativeTime(ago(60 * DAY), now)).toBe("2 mo ago")
    expect(formatRelativeTime(ago(400 * DAY), now)).toBe("1 y ago")
  })

  it("does not invent a future", () => {
    expect(formatRelativeTime(new Date(now.getTime() + HOUR).toISOString(), now)).toBe("just now")
  })

  it("renders a dash for a missing or unparseable value", () => {
    expect(formatRelativeTime(null, now)).toBe("-")
    expect(formatRelativeTime(undefined, now)).toBe("-")
    expect(formatRelativeTime("not a date", now)).toBe("-")
  })
})

describe("nextDay", () => {
  it("crosses the end of a month and a year", () => {
    expect(nextDay("2027-02-28")).toBe("2027-03-01")
    expect(nextDay("2026-12-31")).toBe("2027-01-01")
  })
})

describe("formatHt", () => {
  it("names the price without VAT, and nothing when there is no price", () => {
    expect(formatHt(240)).toBe("240 TND HT")
    expect(formatHt(0)).toBe("0 TND HT")
    expect(formatHt(null)).toBe("-")
  })
})

describe("formatSum", () => {
  it("shows no minus sign for float noise around zero", () => {
    expect(formatSum(0.3 - (0.1 + 0.2))).toBe("0 TND")
  })
})

describe("prices with VAT", () => {
  it("drops the millime that rounding the VAT leaves, as the website does", () => {
    expect(formatTtc(289.999)).toBe("290 TND TTC")
    expect(formatHtAsTtc(243.697, 19)).toBe("290 TND TTC")
    expect(formatHtAsTtc(58.824, 19)).toBe("70 TND TTC")
    expect(formatTtcAmount(49.999)).toBe("50 TND")
  })

  it("keeps what is a real part of the price", () => {
    expect(formatTtc(17.85)).toBe("17.85 TND TTC")
    expect(formatTtc(-95.2)).toBe("-95.2 TND TTC")
  })

  it("never prints a minus before nothing", () => {
    expect(formatTtcAmount(-0.001)).toBe("0 TND")
  })

  it("leaves invoices to the millime, and prices without VAT", () => {
    expect(formatExactTtc(289.999)).toBe("289.999 TND TTC")
    expect(formatHt(243.697)).toBe("243.697 TND HT")
  })
})
