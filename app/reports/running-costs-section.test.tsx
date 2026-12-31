import { beforeEach, describe, expect, it, vi } from "vitest"
import { getAnalyticsExpenses, getAnalyticsRunningCosts } from "@/lib/service"
import { FIGURES_FAILED } from "./figures-text"
import { readPeriod } from "./report-period"
import { RunningCostsTab } from "./running-costs-tab"
import { cardsOf, cells } from "./tab-markup"

vi.mock("@/lib/service", () => ({ getAnalyticsExpenses: vi.fn(), getAnalyticsRunningCosts: vi.fn() }))

const BY_MONTH = "Received and spent by month"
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
  answer(getAnalyticsRunningCosts, [{ month: "2026-10", receivedTtc: 1000, spent: 1086.4 }])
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
    expect(byMonth).toContain(">1,086.4 TND</p>")
    expect(byMonth).toContain("spent from September to October 2026")
    for (const markup of [byMonth, byCategory]) expect(markup).toContain("October 2026, so far")
    const range = { from: "2026-09-01", to: "2026-10-15" }
    expect(getAnalyticsRunningCosts).toHaveBeenCalledWith(range)
    expect(getAnalyticsExpenses).toHaveBeenCalledWith(range)
  })

  it("leads the categories with the largest and its share, never with a second amount spent", async () => {
    const { byCategory } = await open()
    expect(byCategory).toContain(">Rent</p>")
    expect(byCategory).toContain(">the largest, 92% of what was spent from September to October 2026</p>")
    expect(byCategory).not.toContain("1,086.4 TND")
  })

  it("says so when there is nothing in the period, without bars or a table", async () => {
    answer(getAnalyticsRunningCosts, [{ month: "2025-01", receivedTtc: 0, spent: 0 }])
    answer(getAnalyticsExpenses, [])
    const { byMonth, byCategory } = await open(readPeriod("2025-01", "2025-12", "2026-10-15"))
    expect(byMonth).toContain("Nothing received or spent in this period.")
    expect(byCategory).toContain("No expenses in this period.")
    expect(byMonth + byCategory).not.toMatch(/<table|aria-hidden|NaN|so far/)
    expect(byCategory).not.toContain("the largest")
  })

  it.each([
    ["byMonth", "byCategory", getAnalyticsRunningCosts, ">Rent</p>"],
    ["byCategory", "byMonth", getAnalyticsExpenses, ">1,086.4 TND</p>"],
  ] as const)("says that %s could not be loaded and keeps %s", async (failed, kept, load, headline) => {
    vi.mocked(load as () => Promise<unknown>).mockRejectedValue(new Error("down"))
    const cards = await open()
    expect(cards[failed]).toContain(FIGURES_FAILED)
    expect(cards[failed]).not.toMatch(/<table|>0 TND|the largest/)
    expect(cards[kept]).toContain(headline)
  })
})
