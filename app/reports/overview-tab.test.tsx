import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { opportunityStats } from "@/app/community/opportunities/stats"
import {
  getAnalyticsCollection,
  getAnalyticsDayPasses,
  getAnalyticsExpenses,
  getAnalyticsIncome,
  getAnalyticsMembershipMovement,
  getAnalyticsOpenSpace,
  getAnalyticsOpportunities,
  getAnalyticsQuietMembers,
  getAnalyticsReceived,
  getAnalyticsRunningCosts,
} from "@/lib/service"
import { FIGURES_FAILED } from "./figures-text"
import { OverviewTab } from "./overview-tab"
import { readPeriod } from "./report-period"
import { RunningCostsTab } from "./running-costs-tab"
import { cardsOf, cells } from "./tab-markup"

const visit = vi.hoisted(() => ({ answers: [] as Map<string, unknown>[] }))

// Outside a server `cache` remembers nothing: here it does, for one visit.
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  cache: (load: (...args: unknown[]) => unknown) => {
    const answers = new Map<string, unknown>()
    visit.answers.push(answers)
    return (...args: unknown[]) => {
      const key = JSON.stringify(args)
      if (!answers.has(key)) answers.set(key, load(...args))
      return answers.get(key)
    }
  },
}))
vi.mock("@/lib/service", () => ({
  getAnalyticsCollection: vi.fn(),
  getAnalyticsDayPasses: vi.fn(),
  getAnalyticsExpenses: vi.fn(),
  getAnalyticsIncome: vi.fn(),
  getAnalyticsMembershipMovement: vi.fn(),
  getAnalyticsOpenSpace: vi.fn(),
  getAnalyticsOpportunities: vi.fn(),
  getAnalyticsQuietMembers: vi.fn(),
  getAnalyticsReceived: vi.fn(),
  getAnalyticsRunningCosts: vi.fn(),
}))
vi.mock("@/app/community/opportunities/stats", () => ({ opportunityStats: vi.fn() }))
vi.mock("./report-navigation", () => ({ useReportNavigation: () => ({ go: () => {} }) }))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))

const TODAY = "2026-10-15"
const running = readPeriod("2026-09", "2026-10", TODAY)
const over = readPeriod("2025-01", "2025-06", TODAY)
const thisMonth = { from: "2026-10-01", to: TODAY }

type Query = { from: string; to: string }
const byDays = (load: unknown, value: (query: Query) => unknown) =>
  vi.mocked(load as (query: Query) => Promise<unknown>).mockImplementation(async (query) => value(query))
const answer = (load: unknown, value: unknown) => byDays(load, () => value)
const fail = (load: unknown, when: (query: Query) => boolean = () => true) => {
  const loaded = vi.mocked(load as (query: Query) => Promise<unknown>).getMockImplementation()
  byDays(load, (query) => {
    if (when(query)) throw new Error("down")
    return loaded?.(query)
  })
}
const queries = (load: unknown) => vi.mocked(load as (query: Query) => unknown).mock.calls.map(([query]) => query)

const open = async (period = running) => {
  for (const answers of visit.answers) answers.clear()
  const cards = await cardsOf(<OverviewTab period={period} />)
  return (title: string) => {
    const markup = cards.get(title)
    if (!markup) throw new Error(`No card "${title}" among ${[...cards.keys()].join(", ")}`)
    return markup
  }
}
/** Name, value and note of each figure of a card. */
const figures = (markup: string) =>
  [...markup.matchAll(/<dt[^>]*>(.*?)<\/dt><dd[^>]*>(.*?)<\/dd>(?:<dd[^>]*>(.*?)<\/dd>)?/g)].map(([, ...texts]) =>
    texts.map((text) => text?.replace(/<[^>]+>/g, "")),
  )
const links = (markup: string) => [...markup.matchAll(/<a [^>]*?href="([^"]*)"/g)].map(([, href]) => href.replaceAll("&amp;", "&"))

const PER_MONTH = [getAnalyticsReceived, getAnalyticsRunningCosts, getAnalyticsIncome, getAnalyticsMembershipMovement, getAnalyticsOpportunities, getAnalyticsDayPasses]

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ now: new Date(`${TODAY}T09:00:00Z`), toFake: ["Date"] })
  vi.spyOn(console, "warn").mockImplementation(() => {})
  const month = ({ from }: Query) => from.slice(0, 7)
  byDays(getAnalyticsReceived, (query) => [
    { month: month(query), cash: 100, card: 0, check: 0, virement: 0, refundedTtc: 0, receivedTtc: 100, withheldTtc: 0 },
  ])
  byDays(getAnalyticsRunningCosts, (query) => [{ month: month(query), receivedTtc: 100, spent: 40 }])
  byDays(getAnalyticsIncome, (query) => ({
    recurringNowHt: 6150, activeRecurring: 27, months: [{ month: month(query), recurringHt: 60, oneOffHt: 20 }],
  }))
  byDays(getAnalyticsMembershipMovement, (query) => [
    { month: month(query), started: 5, ended: 2, activeAtEnd: query.from === thisMonth.from ? 11 : 99 },
  ])
  byDays(getAnalyticsOpportunities, (query) => ({ months: [{ month: month(query), arrived: 4, won: 1, lost: 0, open: 3 }] }))
  byDays(getAnalyticsDayPasses, (query) => ({ months: [{ month: month(query), sold: 7, paid: 6, incomeHt: 10 }], regulars: [] }))
  answer(getAnalyticsCollection, {
    averageDaysToPay: 12, invoicesCounted: 3,
    late: [{ age: "1-30", count: 3, owedTtc: 386.75 }, { age: "61+", count: 1, owedTtc: 90 }],
  })
  answer(getAnalyticsOpenSpace, { seats: 9, seatsSoldToday: 7 })
  answer(getAnalyticsQuietMembers, { total: 63, rows: [] })
  answer(opportunityStats, { byStage: [{ stage: "new", count: 4, expectedValue: 240 }], bySource: [], byWeek: [] })
})
afterEach(() => vi.useRealTimers())

describe("the Overview tab", () => {
  it("has Now first, the period under it, and the two charts side by side", async () => {
    const cards = await cardsOf(<OverviewTab period={running} />)
    expect([...cards].map(([title, markup]) => [title, markup.includes("xl:col-span-2") ? "wide" : "half"])).toEqual([
      ["Now", "wide"],
      ["This period", "wide"],
      ["Received", "half"],
      ["Memberships started and ended", "half"],
    ])
  })

  it("says how things stand now, and leads to the tabs behind it", async () => {
    const now = (await open())("Now")
    expect(figures(now)).toEqual([
      ["Late invoices", "476.75 TND TTC", "4 invoices"],
      ["Recurring income", "6,150 TND HT", "a month, from 27 memberships"],
      ["Active memberships", "11", "right now"],
      ["Quiet members", "63", "no check-in for 14 days or more"],
      ["Open opportunities", "4", "right now"],
      ["Seats sold today", "7 of 9", "held by memberships with daily access"],
    ])
    expect(links(now)).toEqual([
      "/reports?tab=money&from=2026-09&to=2026-10",
      "/reports?tab=people&from=2026-09&to=2026-10",
    ])
  })

  it("keeps every figure of Now when the period is another one", async () => {
    const before = figures((await open())("Now"))
    expect(figures((await open(over))("Now"))).toEqual(before)
  })

  it("holds the running month against whole months a year before", async () => {
    const period = (await open())("This period")
    expect(period).toContain("September to October 2026, October so far.")
    const earlier = "in September to October 2025, whole months"
    expect(figures(period)).toEqual([
      ["Received", "100 TND TTC", `100 TND TTC ${earlier}`],
      ["Spent", "40 TND", `40 TND ${earlier}`],
      ["Income HT", "80 TND", `80 TND ${earlier}`],
      ["Memberships", "+3", `+3 ${earlier}`],
      ["Opportunities", "1 won of 4", `1 won of 4 ${earlier}`],
      ["Day passes sold", "7", `7 ${earlier}`],
    ])
    expect(links(period).map((href) => new URLSearchParams(href.split("?")[1]).get("tab"))).toEqual([
      "money", "running-costs", "money", "people", "opportunities", "people",
    ])
  })

  it.each([running, over])("spent the same as the Running costs tab says, whatever the categories add up to", async (period) => {
    byDays(getAnalyticsRunningCosts, ({ from }) => [
      { month: from.slice(0, 7), receivedTtc: 0, spent: 1086.4 },
      { month: "2026-10", receivedTtc: 0, spent: 0.1 },
    ])
    answer(getAnalyticsExpenses, [{ categoryId: "r", name: "Rent", month: period.fromMonth, amount: 999 }])
    const spent = figures((await open(period))("This period")).find(([label]) => label === "Spent")?.[1]
    const costs = await cardsOf(<RunningCostsTab period={period} />)
    expect(spent).toBe("1,086.5 TND")
    expect(costs.get("Received and spent by month")).toContain(`>${spent}</p>`)
    expect([...costs.values()].filter((markup) => /font-extrabold[^>]*>[\d,.]+ TND</.test(markup))).toHaveLength(1)
  })

  it("asks once for the period, once for the year before, though figures and charts share the answers", async () => {
    await open(over)
    const period = { from: "2025-01-01", to: "2025-06-30" }
    const earlier = { from: "2024-01-01", to: "2024-06-30" }
    for (const load of PER_MONTH) {
      const asked = queries(load)
      expect(asked).toHaveLength(load === getAnalyticsMembershipMovement ? 3 : 2)
      expect(asked).toEqual(expect.arrayContaining([period, earlier]))
    }
    expect(queries(getAnalyticsMembershipMovement)).toContainEqual(thisMonth)
    expect(queries(getAnalyticsCollection)).toEqual([period])
    expect(getAnalyticsQuietMembers).toHaveBeenCalledExactlyOnceWith({ days: 14 })
    expect(opportunityStats).toHaveBeenCalledExactlyOnceWith(undefined, undefined, undefined, undefined, undefined)
  })

  it.each([running, over])("asks for the open space of yesterday alone, whatever the period", async (period) => {
    await open(period)
    expect(queries(getAnalyticsOpenSpace)).toEqual([{ from: "2026-10-14", to: "2026-10-14" }])
  })

  it("keeps the six figures when the year before could not be loaded", async () => {
    const values = figures((await open())("This period")).map(([, value]) => value)
    for (const load of PER_MONTH) fail(load, ({ from }) => from < "2026")
    const card = await open()
    const alone = figures(card("This period"))
    expect(alone.map(([, value]) => value)).toEqual(values)
    for (const [, , note] of alone) expect(note).toBe("the period before could not be loaded")
    expect(cells(card("Received"))).toHaveLength(1)
  })

  it("puts a dash for a figure that could not be loaded, and keeps the others", async () => {
    fail(getAnalyticsReceived)
    const card = await open()
    const [received, ...others] = figures(card("This period"))
    expect(received).toEqual(["Received", "–", "could not be loaded"])
    expect(others.map(([, value]) => value)).not.toContain("–")
    expect(card("Received")).toContain(FIGURES_FAILED)
    expect(card("Memberships started and ended")).not.toContain(FIGURES_FAILED)
  })

  it.each([
    ["Late invoices", getAnalyticsCollection],
    ["Recurring income", getAnalyticsIncome],
    ["Active memberships", getAnalyticsMembershipMovement],
    ["Quiet members", getAnalyticsQuietMembers],
    ["Seats sold today", getAnalyticsOpenSpace],
  ])("puts a dash in Now for %s alone when it could not be loaded", async (label, load) => {
    fail(load)
    const failed = figures((await open())("Now")).filter(([, value]) => value === "–")
    expect(failed).toEqual([[label, "–", "could not be loaded"]])
  })

  it("puts a dash for the open opportunities when their stats did not load", async () => {
    answer(opportunityStats, null)
    expect(figures((await open())("Now"))[4]).toEqual(["Open opportunities", "–", "could not be loaded"])
  })
})
