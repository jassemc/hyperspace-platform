import { beforeEach, describe, expect, it, vi } from "vitest"
import { getAnalyticsExpenses, getComparedRunningCosts } from "@/lib/service"
import { FIGURES_FAILED } from "./figures-text"
import { readPeriod } from "./report-period"
import { RunningCostsTab } from "./running-costs-tab"
import { cardsOf, cells, shareRows } from "./tab-markup"

vi.mock("@/lib/service", () => ({ getAnalyticsExpenses: vi.fn(), getComparedRunningCosts: vi.fn() }))

const BY_MONTH = "Income and costs"
const BY_CATEGORY = "Where the money goes"
const period = readPeriod("2026-09", "2026-10", "2026-10-15")

const answer = (load: unknown, value: unknown) => vi.mocked(load as () => Promise<unknown>).mockResolvedValue(value)
const open = async (shown = period) => {
  const cards = await cardsOf(<RunningCostsTab period={shown} />)
  expect([...cards.keys()]).toEqual([BY_MONTH, BY_CATEGORY])
  return { byMonth: cards.get(BY_MONTH)!, byCategory: cards.get(BY_CATEGORY)! }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "warn").mockImplementation(() => {})
  answer(getComparedRunningCosts, { current: [{ month: "2026-10", receivedTtc: 1000, spent: 1086.4 }], before: [] })
  answer(getAnalyticsExpenses, [
    { categoryId: "s", name: "Supplies", month: "2026-10", amount: 86.4 },
    { categoryId: "r", name: "Rent", month: "2026-10", amount: 1000 },
  ])
})

describe("the Running costs tab", () => {
  it("gives both cards the whole width", async () => {
    for (const markup of Object.values(await open())) expect(markup).toContain("xl:col-span-2")
  })

  it("shows what was spent over the period, by month and by category", async () => {
    const { byMonth, byCategory } = await open()
    expect(cells(byMonth)).toEqual([
      ["September 2026", "0 TND", "0 TND", "0 TND"],
      ["October 2026, so far", "1,000 TND", "1,086.4 TND", "-86.4 TND"],
    ])
    expect(cells(byCategory)).toEqual([
      ["Rent", "0 TND", "1,000 TND", "1,000 TND"],
      ["Supplies", "0 TND", "86.4 TND", "86.4 TND"],
    ])
    expect(byMonth.replace(/<[^>]+>/g, "|")).toMatch(/Received\|+1,000 TND\|+Costs\|+1,086.4 TND\|+Left over\|+-86.4 TND\|+before salaries and taxes/)
    for (const markup of [byMonth, byCategory]) expect(markup).toContain("October 2026, so far")
    const range = { from: "2026-09-01", to: "2026-10-15" }
    expect(getComparedRunningCosts).toHaveBeenCalledExactlyOnceWith({ ...range, compareFrom: "2025-09-01", compareTo: "2025-10-15" })
    expect(getAnalyticsExpenses).toHaveBeenCalledWith(range)
  })

  it("draws each figure in the colour of its part of the chart", async () => {
    const { byMonth } = await open()
    expect([...byMonth.matchAll(/data-slot="spark" class="[^"]*?(text-[\w-]+)"/g)].map(([, colour]) => colour)).toEqual([
      "text-series-1", "text-series-2", "text-foreground",
    ])
  })

  it("gives each category its share", async () => {
    const { byCategory } = await open()
    expect(shareRows(byCategory)).toEqual([["Rent", "1,000 TND", "92%"], ["Supplies", "86.4 TND", "8%"]])
  })

  it("puts income, costs and what is left in one chart", async () => {
    const { byMonth } = await open()
    for (const name of ["Received", "Costs", "Left over"]) expect(byMonth).toMatch(new RegExp(`aria-pressed="true"[^]*?>${name}</span></button>`))
  })

  const withBefore = (before: { receivedTtc: number; spent: number }) =>
    answer(getComparedRunningCosts, {
      current: [{ month: "2026-09-03", receivedTtc: 1200, spent: 300 }],
      before: [{ month: "2026-08-20", ...before }],
    })

  it("holds a single month against the month before, day by day", async () => {
    withBefore({ receivedTtc: 1000, spent: 600 })
    const { byMonth, byCategory } = await open(readPeriod("2026-09", "2026-09", "2026-10-15"))
    expect(vi.mocked(getComparedRunningCosts).mock.calls.map(([query]) => query)).toEqual([
      { from: "2026-09-01", to: "2026-09-30", groupBy: "day", compareFrom: "2026-08-01", compareTo: "2026-08-31" },
    ])
    expect(byMonth).toContain("Compared with August 2026.")
    const words = byMonth.replace(/<[^>]+>/g, "")
    expect(words).toContain("20% more than before")
    expect(words).toContain("50% less than before")
    expect(cells(byMonth)).toHaveLength(30)
    expect(cells(byMonth)[2]).toEqual(["3 September 2026", "1,200 TND", "300 TND", "900 TND"])
    // The list says it all: a table by month would hold one month.
    expect(byCategory).not.toContain("<table")
  })

  it("speaks of no comparison when there is nothing to hold it against", async () => {
    withBefore({ receivedTtc: 0, spent: 0 })
    const { byMonth } = await open(readPeriod("2026-09", "2026-09", "2026-10-15"))
    expect(byMonth.replace(/<[^>]+>/g, "")).not.toMatch(/Compared with|than before/)
  })

  it("says so when there is nothing in the period, without bars or a table", async () => {
    answer(getComparedRunningCosts, { current: [{ month: "2025-01", receivedTtc: 0, spent: 0 }], before: [] })
    answer(getAnalyticsExpenses, [])
    const { byMonth, byCategory } = await open(readPeriod("2025-01", "2025-12", "2026-10-15"))
    expect(byMonth).toContain("Nothing received or spent in this period.")
    expect(byCategory).toContain("No expenses in this period.")
    expect(byMonth + byCategory).not.toMatch(/<table|aria-hidden|NaN|so far/)
  })

  it.each([
    ["byMonth", "byCategory", getComparedRunningCosts, ">Rent</span>"],
    ["byCategory", "byMonth", getAnalyticsExpenses, ">1,086.4 TND"],
  ] as const)("says that %s could not be loaded and keeps %s", async (failed, kept, load, headline) => {
    vi.mocked(load as () => Promise<unknown>).mockRejectedValue(new Error("down"))
    const cards = await open()
    expect(cards[failed]).toContain(FIGURES_FAILED)
    expect(cards[failed]).not.toMatch(/<table|>0 TND/)
    expect(cards[kept]).toContain(headline)
  })
})
