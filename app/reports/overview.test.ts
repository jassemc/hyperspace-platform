import { describe, expect, it } from "vitest"
import { changeFrom, periodTotals, periodTrends, thisPeriod, type PeriodTotals } from "./overview"
import { readPeriod } from "./report-period"

const TODAY = "2026-10-15"
const over = readPeriod("2026-01", "2026-06", TODAY)

const loaded = {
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
const NOTHING_LOADED = { income: null, movement: null, opportunities: null, dayPasses: null }
const NO_TOTALS: PeriodTotals = {
  incomeHt: null, started: null, ended: null, arrived: null, won: null, passesSold: null,
}

const now: PeriodTotals = { incomeHt: 6150.5, started: 9, ended: 7, arrived: 19, won: 6, passesSold: 1200 }
const before: PeriodTotals = { incomeHt: 5000, started: 3, ended: 4, arrived: 10, won: 3, passesSold: 12 }
const trends = periodTrends(loaded)
const figures = (totals = now, earlier: PeriodTotals | null = before) => thisPeriod(totals, earlier, trends, over)
const figure = (label: string, ...args: Parameters<typeof figures>) => figures(...args).find((one) => one.label === label)

describe("periodTotals", () => {
  it("adds up the months", () => {
    expect(periodTotals(loaded)).toEqual({
      incomeHt: 1200.5, started: 6, ended: 5, arrived: 23, won: 7, passesSold: 16,
    })
  })

  it("is null for what could not be loaded, and keeps the others", () => {
    expect(periodTotals(NOTHING_LOADED)).toEqual(NO_TOTALS)
    expect(periodTotals({ ...loaded, movement: null })).toEqual({ ...periodTotals(loaded), started: null, ended: null })
  })
})

describe("periodTrends", () => {
  it("follows each figure over the steps of the period", () => {
    expect(trends).toEqual({
      income: { kind: "bars", values: [800, 400.5] },
      memberships: { kind: "line", values: [12, 10] },
      opportunities: { kind: "bars", values: [4, 19] },
      passes: { kind: "bars", values: [14, 2] },
    })
  })
})

describe("changeFrom", () => {
  it.each([
    [100, 112, 0.12],
    [100, 50, -0.5],
    [100, 100.2, undefined],
    [0, 50, undefined],
    [-20, 50, undefined],
    [null, 50, undefined],
    [100, null, undefined],
  ])("from %s to %s is %s", (earlier, later, change) => expect(changeFrom(earlier, later)).toEqual(change))
})

describe("thisPeriod", () => {
  it("writes each figure with its trend and its change, linked to its tab", () => {
    const link = (tab: string) => ({ tab, href: `/reports?tab=${tab}&from=2026-01&to=2026-06` })
    expect(figures()).toEqual([
      { label: "Income HT", value: "6,150.5 TND", change: 0.2301, spark: trends.income, ...link("money") },
      { label: "Memberships", value: "+2", change: undefined, spark: trends.memberships, ...link("people") },
      { label: "Opportunities", value: "6 won of 19", change: undefined, spark: trends.opportunities, ...link("opportunities") },
      { label: "Day passes sold", value: "1,200", change: 99, spark: trends.passes, ...link("people") },
    ].map((one) => ({ ...one, change: one.change === undefined ? undefined : expect.closeTo(one.change, 6) })))
  })

  it.each([
    [9, 7, "+2"],
    [3, 4, "-1"],
    [5, 5, "0"],
  ])("signs the memberships: %d started and %d ended", (started, ended, value) =>
    expect(figure("Memberships", { ...now, started, ended })?.value).toBe(value))

  it("keeps the figures, without a change, when nothing of the period before could be loaded", () => {
    const alone = figures(now, null)
    expect(alone.map(({ value }) => value)).toEqual(figures().map(({ value }) => value))
    for (const { change } of alone) expect(change).toBeUndefined()
  })

  it("puts a dash for a figure that could not be loaded, whatever the period before", () => {
    expect(figure("Income HT", { ...now, incomeHt: null })).toMatchObject({ value: "–", note: "could not be loaded" })
    expect(figures(NO_TOTALS).map(({ value, note }) => [value, note])).toEqual(
      Array.from({ length: 4 }, () => ["–", "could not be loaded"]),
    )
  })

  it("does not take zero for a failure", () => {
    const zeros: PeriodTotals = { incomeHt: 0, started: 0, ended: 0, arrived: 0, won: 0, passesSold: 0 }
    expect(figures(zeros, zeros).map(({ value }) => value)).toEqual(["0 TND", "0", "0 won of 0", "0"])
  })
})
