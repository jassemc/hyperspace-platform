import { describe, expect, it } from "vitest"
import { periodTotals, thisPeriod, type PeriodTotals } from "./overview"
import { periodInWords, readPeriod, yearBefore } from "./report-period"

const TODAY = "2026-10-15"
const over = readPeriod("2026-01", "2026-06", TODAY)
const running = readPeriod("2026-01", "2026-10", TODAY)

const received = (month: string, receivedTtc: number) => ({
  month, cash: 0, card: 0, check: 0, virement: 0, refundedTtc: 0, receivedTtc, withheldTtc: 0,
})
const loaded = {
  received: [received("2026-01", 100.1), received("2026-02", 20.2)],
  runningCosts: [{ month: "2026-01", receivedTtc: 0, spent: 30 }, { month: "2026-02", receivedTtc: 0, spent: 12.5 }],
  income: {
    recurringNowHt: 6150,
    activeRecurring: 27,
    months: [{ month: "2026-01", recurringHt: 600, oneOffHt: 200 }, { month: "2026-02", recurringHt: 450.5, oneOffHt: -50 }],
  },
  movement: [
    { month: "2026-01", started: 5, ended: 2, activeAtEnd: 12 },
    { month: "2026-02", started: 1, ended: 3, activeAtEnd: 10 },
  ],
  opportunities: {
    months: [{ month: "2026-01", arrived: 4, won: 1, lost: 2, open: 1 }, { month: "2026-02", arrived: 19, won: 6, lost: 3, open: 10 }],
  },
  dayPasses: { months: [{ month: "2026-01", sold: 14, paid: 11, incomeHt: 352.94 }, { month: "2026-02", sold: 2, paid: 0, incomeHt: 0 }] },
}
const NOTHING_LOADED = { received: null, runningCosts: null, income: null, movement: null, opportunities: null, dayPasses: null }
const NO_TOTALS: PeriodTotals = {
  receivedTtc: null, spent: null, incomeHt: null, started: null, ended: null, arrived: null, won: null, passesSold: null,
}

const now: PeriodTotals = { receivedTtc: 8420, spent: 1310, incomeHt: 6150.5, started: 9, ended: 7, arrived: 19, won: 6, passesSold: 1200 }
const before: PeriodTotals = { receivedTtc: 4200, spent: 1180, incomeHt: 0, started: 3, ended: 4, arrived: 10, won: 3, passesSold: 12 }
const figures = (totals = now, earlier: PeriodTotals | null = before, period = over) =>
  thisPeriod(totals, earlier, periodInWords(yearBefore(period)), period)
const figure = (label: string, ...args: Parameters<typeof figures>) => figures(...args).find((one) => one.label === label)

describe("periodTotals", () => {
  it("adds up the months", () => {
    expect(periodTotals(loaded)).toEqual({
      receivedTtc: 120.3, spent: 42.5, incomeHt: 1200.5, started: 6, ended: 5, arrived: 23, won: 7, passesSold: 16,
    })
  })

  it("is null for what could not be loaded, and keeps the others", () => {
    expect(periodTotals(NOTHING_LOADED)).toEqual(NO_TOTALS)
    expect(periodTotals({ ...loaded, movement: null })).toEqual({ ...periodTotals(loaded), started: null, ended: null })
  })
})

describe("thisPeriod", () => {
  it("writes the six figures, each against the same months a year before and linked to its tab", () => {
    const link = (tab: string) => ({ tab, href: `/reports?tab=${tab}&from=2026-01&to=2026-06` })
    expect(figures()).toEqual([
      { label: "Received", value: "8,420 TND TTC", note: "4,200 TND TTC in January to June 2025", ...link("money") },
      { label: "Spent", value: "1,310 TND", note: "1,180 TND in January to June 2025", ...link("running-costs") },
      { label: "Income HT", value: "6,150.5 TND", note: "0 TND in January to June 2025", ...link("money") },
      { label: "Memberships", value: "+2", note: "-1 in January to June 2025", ...link("people") },
      { label: "Opportunities", value: "6 won of 19", note: "3 won of 10 in January to June 2025", ...link("opportunities") },
      { label: "Day passes sold", value: "1,200", note: "12 in January to June 2025", ...link("people") },
    ])
  })

  it("says that the earlier months are whole while the last month is still running", () => {
    for (const { note } of figures(now, before, running)) expect(note).toMatch(/ in January to October 2025, whole months$/)
  })

  it("says so of one running month in the singular, and nothing of one that is over", () => {
    const month = (name: string) => readPeriod(name, name, TODAY)
    expect(figure("Received", now, before, month("2026-10"))?.note).toBe("4,200 TND TTC in October 2025, whole month")
    expect(figure("Received", now, before, month("2026-09"))?.note).toBe("4,200 TND TTC in September 2025")
  })

  it.each([
    [9, 7, "+2"],
    [3, 4, "-1"],
    [5, 5, "0"],
  ])("signs the memberships: %d started and %d ended", (started, ended, value) =>
    expect(figure("Memberships", { ...now, started, ended })?.value).toBe(value))

  it("keeps the figures when nothing of the year before could be loaded", () => {
    const alone = figures(now, null)
    expect(alone.map(({ value }) => value)).toEqual(figures().map(({ value }) => value))
    for (const { note } of alone) expect(note).toBe("the period before could not be loaded")
  })

  it("says so for the one earlier figure that could not be loaded", () => {
    const earlier = { ...before, spent: null, ended: null, won: null }
    const failed = figures(now, earlier, running).filter(({ note }) => note === "the period before could not be loaded")
    expect(failed.map(({ label }) => label)).toEqual(["Spent", "Memberships", "Opportunities"])
  })

  it("puts a dash for a figure of the period that could not be loaded, whatever the year before", () => {
    expect(figure("Received", { ...now, receivedTtc: null })).toMatchObject({ value: "–", note: "could not be loaded" })
    expect(figures(NO_TOTALS).map(({ value, note }) => [value, note])).toEqual(
      Array.from({ length: 6 }, () => ["–", "could not be loaded"]),
    )
  })

  it("does not take zero for a failure", () => {
    const zeros: PeriodTotals = { receivedTtc: 0, spent: 0, incomeHt: 0, started: 0, ended: 0, arrived: 0, won: 0, passesSold: 0 }
    expect(figures(zeros, zeros).map(({ value }) => value)).toEqual(["0 TND TTC", "0 TND", "0 TND", "0", "0 won of 0", "0"])
    expect(figure("Received", zeros, zeros)?.note).toBe("0 TND TTC in January to June 2025")
  })
})
