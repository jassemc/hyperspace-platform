import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { memberStats } from "@/app/community/members/stats"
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
  getAnalyticsRevenue,
  getAnalyticsRunningCosts,
} from "@/lib/service"
import { noLocationYet } from "@/lib/locations"
import { FIGURES_FAILED } from "./figures-text"
import { OverviewTab } from "./overview-tab"
import { readPeriod } from "./report-period"
import { RunningCostsTab } from "./running-costs-tab"
import { cardsOf } from "./tab-markup"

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
  getAnalyticsRevenue: vi.fn(),
  getAnalyticsRunningCosts: vi.fn(),
}))
vi.mock("@/app/community/members/stats", async () => ({
  ...(await import("@/app/community/members/totals")),
  memberStats: vi.fn(),
}))
vi.mock("@/app/community/opportunities/stats", () => ({ opportunityStats: vi.fn() }))
vi.mock("./report-navigation", () => ({ useReportNavigation: () => ({ go: () => {} }) }))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis", noLocationYet: vi.fn() }))

const TODAY = "2026-10-15"
const running = readPeriod("2026-09", "2026-10", TODAY)
const over = readPeriod("2025-01", "2025-06", TODAY)
const lastYear = { from: "2025-11-01", to: TODAY }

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
    // A figure without a note is followed by its small chart, which has no text.
    texts.map((text) => text?.replace(/<[^>]+>/g, "") || undefined),
  )
const links = (markup: string) => [...markup.matchAll(/<a [^>]*?href="([^"]*)"/g)].map(([, href]) => href.replaceAll("&amp;", "&"))

const PER_MONTH = [getAnalyticsRunningCosts, getAnalyticsIncome, getAnalyticsMembershipMovement, getAnalyticsOpportunities, getAnalyticsDayPasses]

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ now: new Date(`${TODAY}T09:00:00Z`), toFake: ["Date"] })
  vi.spyOn(console, "warn").mockImplementation(() => {})
  const month = ({ from }: Query) => from.slice(0, 7)
  answer(getAnalyticsRevenue, [{ bucket: "Full time", totalHt: 80, totalVat: 0, totalTtc: 80, chargeCount: 1 }])
  answer(getAnalyticsExpenses, [{ categoryId: "r", name: "Rent", month: "2026-10", amount: 40 }])
  answer(memberStats, { total: 120, withCompany: 80, byStatus: [{ status: "active", count: 100 }], byWeek: [] })
  byDays(getAnalyticsRunningCosts, (query) => [{ month: month(query), receivedTtc: 100, spent: 40 }])
  byDays(getAnalyticsIncome, (query) => ({
    recurringNowHt: 6150, activeRecurring: 27, months: [{ month: month(query), recurringHt: 60, oneOffHt: 20 }],
  }))
  byDays(getAnalyticsMembershipMovement, (query) => [
    { month: month(query), started: 5, ended: 2, activeAtEnd: query.from === lastYear.from ? 11 : 99 },
  ])
  byDays(getAnalyticsOpportunities, (query) => ({ months: [{ month: month(query), arrived: 4, won: 1, lost: 0, open: 3 }] }))
  byDays(getAnalyticsDayPasses, (query) => ({ months: [{ month: month(query), sold: 7, paid: 6, incomeHt: 10 }], regulars: [] }))
  answer(getAnalyticsCollection, {
    averageDaysToPay: 12, invoicesCounted: 3,
    late: [{ age: "1-30", count: 3, owedTtc: 386.75 }, { age: "61+", count: 1, owedTtc: 90 }],
  })
  answer(noLocationYet, false)
  answer(getAnalyticsOpenSpace, { seats: 9, seatsSoldToday: 7 })
  answer(getAnalyticsQuietMembers, { total: 63, rows: [] })
  answer(opportunityStats, { byStage: [{ stage: "new", count: 4, expectedValue: 240 }], bySource: [], byWeek: [] })
})
afterEach(() => vi.useRealTimers())

describe("the Overview tab", () => {
  it("starts with income and costs, and ends with the two shares side by side", async () => {
    const cards = await cardsOf(<OverviewTab period={running} />)
    expect([...cards].map(([title, markup]) => [title, markup.includes("xl:col-span-2") ? "wide" : "half"])).toEqual([
      ["Income and costs", "wide"],
      ["In figures", "wide"],
      ["Now", "wide"],
      ["Where the income comes from", "half"],
      ["Where the money goes", "half"],
    ])
  })

  it("says how things stand now, and leads to the tabs behind it", async () => {
    const now = (await open())("Now")
    expect(figures(now)).toEqual([
      ["Late invoices", "476.75 TND TTC", "4 invoices"],
      ["Recurring income", "6,150 TND HT", "a month"],
      ["Active memberships", "11", undefined],
      ["Quiet members", "63", "no visit lately"],
      ["Open opportunities", "4", undefined],
      ["Seats sold today", "7 of 9", undefined],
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

  it("holds the running month against the same days a year before", async () => {
    byDays(getAnalyticsIncome, ({ from }) => ({
      recurringNowHt: 6150, activeRecurring: 27, months: [{ month: from.slice(0, 7), recurringHt: from < "2026" ? 40 : 60, oneOffHt: 0 }],
    }))
    const period = (await open())("In figures")
    expect(period).toContain("Compared with September to October 2025, up to 15 October.")
    expect(figures(period).map(([label, value]) => [label, value])).toEqual([
      ["Income HT", "60 TND50%50% more than before"],
      ["Memberships", "+3"],
      ["Opportunities", "1 won of 4"],
      ["Day passes sold", "7"],
    ])
    expect(links(period).map((href) => new URLSearchParams(href.split("?")[1]).get("tab"))).toEqual([
      "money", "people", "opportunities", "people",
    ])
  })

  it("asks for the days of a single month and of the month before", async () => {
    await open(readPeriod("2026-09", "2026-09", TODAY))
    for (const load of PER_MONTH) {
      expect(queries(load)).toEqual(
        expect.arrayContaining([
          { from: "2026-09-01", to: "2026-09-30", groupBy: "day" },
          { from: "2026-08-01", to: "2026-08-31", groupBy: "day" },
        ]),
      )
    }
  })

  it.each([running, over])("has the same income and costs as the Running costs tab", async (period) => {
    const card = (await open(period))("Income and costs")
    const costs = await cardsOf(<RunningCostsTab period={period} />)
    expect(figures(card)).toEqual(figures(costs.get("Income and costs") ?? ""))
    expect(figures(card).map(([label, value]) => [label, value])).toEqual([["Received", "100 TND"], ["Costs", "40 TND"], ["Left over", "60 TND"]])
  })

  it("asks once for the period, once for the year before, though figures and charts share the answers", async () => {
    await open(over)
    const period = { from: "2025-01-01", to: "2025-06-30" }
    const earlier = { from: "2024-01-01", to: "2024-06-30" }
    for (const load of PER_MONTH) {
      const asked = queries(load)
      expect(asked).toHaveLength(load === getAnalyticsMembershipMovement || load === getAnalyticsIncome ? 3 : 2)
      expect(asked).toEqual(expect.arrayContaining([period, earlier]))
    }
    expect(queries(getAnalyticsMembershipMovement)).toContainEqual(lastYear)
    expect(queries(getAnalyticsCollection)).toEqual([period])
    expect(getAnalyticsQuietMembers).toHaveBeenCalledExactlyOnceWith({ days: 14 })
    expect(opportunityStats).toHaveBeenCalledExactlyOnceWith(undefined, undefined, undefined, undefined, undefined)
  })

  it.each([running, over])("asks for the open space of yesterday alone, whatever the period", async (period) => {
    await open(period)
    expect(queries(getAnalyticsOpenSpace)).toEqual([{ from: "2026-10-14", to: "2026-10-14" }])
  })

  it("keeps the figures when the period before could not be loaded", async () => {
    const values = figures((await open())("In figures")).map(([, value]) => value)
    for (const load of PER_MONTH) fail(load, ({ from, to }) => to < "2026" && from < "2026")
    const card = (await open())("In figures")
    expect(figures(card).map(([, value]) => value)).toEqual(values)
    expect(card).toContain("The period before could not be loaded.")
  })

  it("puts a dash for a figure that could not be loaded, and keeps the others", async () => {
    fail(getAnalyticsDayPasses)
    fail(getAnalyticsRunningCosts)
    const card = await open()
    const all = figures(card("In figures"))
    expect(all.at(-1)).toEqual(["Day passes sold", "–", "could not be loaded"])
    expect(all.slice(0, -1).map(([, value]) => value)).not.toContain("–")
    expect(card("Income and costs")).toContain(FIGURES_FAILED)
    expect(card("Where the money goes")).not.toContain(FIGURES_FAILED)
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

it("leads from the seats sold to the locations when there is none yet", async () => {
  fail(getAnalyticsOpenSpace)
  answer(noLocationYet, true)
  const now = (await open())("Now")
  expect(figures(now)).toContainEqual(["Seats sold today", "–", "no location yet, add one"])
  expect(links(now)).toContain("/settings/locations")
  expect(now).not.toContain("could not be loaded")
})
