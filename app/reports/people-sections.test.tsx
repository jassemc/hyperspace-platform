import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { memberStats } from "@/app/community/members/stats"
import { membershipStats } from "@/app/community/memberships/stats"
import { opportunityStats } from "@/app/community/opportunities/stats"
import {
  getAnalyticsMemberships,
  getAnalyticsDayPasses,
  getAnalyticsMembershipMovement,
  getAnalyticsOpportunities,
  getAnalyticsQuietMembers,
  getAnalyticsTrialDays,
} from "@/lib/service"
import { TrendChart } from "./bars"
import { FIGURES_FAILED } from "./figures-text"
import { OpportunitiesTab } from "./opportunities-tab"
import { PeopleTab } from "./people-tab"
import { readPeriod } from "./report-period"
import { cardsOf, cells, shareRows } from "./tab-markup"

vi.mock("@/lib/service", () => ({
  getAnalyticsDayPasses: vi.fn(),
  getAnalyticsMembershipMovement: vi.fn(),
  getAnalyticsMemberships: vi.fn(),
  getAnalyticsOpportunities: vi.fn(),
  getAnalyticsQuietMembers: vi.fn(),
  getAnalyticsTrialDays: vi.fn(),
}))
vi.mock("@/app/community/members/stats", async () => ({
  ...(await import("@/app/community/members/totals")),
  memberStats: vi.fn(),
}))
vi.mock("@/app/community/memberships/stats", async () => ({
  ...(await import("@/app/community/memberships/totals")),
  membershipStats: vi.fn(),
}))
vi.mock("@/app/community/opportunities/stats", () => ({ opportunityStats: vi.fn() }))
// Drawn as they are, and what the month charts were given can be read.
vi.mock("./bars", async (importOriginal) => {
  const bars = await importOriginal<typeof import("./bars")>()
  return { ...bars, TrendChart: vi.fn(bars.TrendChart) }
})
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))

const TODAY = "2026-10-15"
const running = readPeriod("2026-09", "2026-10", TODAY)
const over = readPeriod("2025-01", "2025-12", TODAY)

const answer = (load: unknown, value: unknown) => vi.mocked(load as () => Promise<unknown>).mockResolvedValue(value)
const fail = (load: unknown) => vi.mocked(load as () => Promise<unknown>).mockRejectedValue(new Error("down"))
const opener = (Tab: typeof PeopleTab) => async (period = running) => {
  const cards = await cardsOf(<Tab period={period} />)
  return (title: string) => {
    const markup = cards.get(title)
    if (!markup) throw new Error(`No card "${title}" among ${[...cards.keys()].join(", ")}`)
    return markup
  }
}
const openPeople = opener(PeopleTab)
const openOpportunities = opener(OpportunitiesTab)
const layout = async (tab: React.ReactElement) =>
  [...(await cardsOf(tab))].map(([title, markup]) => [title, markup.includes("xl:col-span-2") ? "wide" : "half"])
const chart = (first: string) => vi.mocked(TrendChart).mock.calls.map(([props]) => props).find(({ legend }) => legend[0] === first)

const movementMonth = (month: string, started: number, ended: number, activeAtEnd: number) => ({ month, started, ended, activeAtEnd })
const quiet = (id: number, figures: object = {}) => ({
  memberId: `m${id}`, memberName: `Person ${id}`, planName: "Full time", lastCheckinAt: null, daysSince: 20, ...figures,
})
const trialMonth = (month: string, figures: object = {}) => ({
  month, requested: 0, requestedCame: 0, came: 0, bought: 0, tookMembership: 0, repeats: 0, stillCounting: false, ...figures,
})
const regular = (id: number, figures: object = {}) => ({
  memberId: `m${id}`, memberName: `Person ${id}`, bought: 3, paidHt: 0, lastCheckinAt: null, ...figures,
})
const noOpportunities = {
  months: [{ month: "2026-10", arrived: 0, won: 0, lost: 0, open: 0 }],
  bySource: [], byInterest: [], hoursToFirstContact: null, contactedCounted: 0, daysToWon: null, wonCounted: 0,
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ now: new Date(`${TODAY}T09:00:00Z`), toFake: ["Date"] })
  vi.spyOn(console, "warn").mockImplementation(() => {})
  answer(memberStats, { total: 120, withCompany: 80, byStatus: [{ status: "active", count: 57 }], byWeek: [{ week: "2026-10-12", created: 3, joined: 2 }] })
  answer(membershipStats, { total: 90, byStatus: [], byPlan: [], byBillTo: [], byWeek: [{ week: "2026-10-12", created: 5, starting: 0 }] })
  answer(opportunityStats, { byStage: [{ stage: "new", count: 4, expectedValue: 240 }], bySource: [], byWeek: [] })
  answer(getAnalyticsMembershipMovement, [movementMonth("2026-09", 5, 2, 12), movementMonth("2026-10", 1, 3, 11)])
  answer(getAnalyticsMemberships, {
    activeByPlan: [{ planName: "Full time", activeCount: 12 }, { planName: "Flex", activeCount: 3 }],
    expiring: [{ companyName: null, memberName: "Person 1", planName: "Flex", endsAt: "2026-10-31" }],
    churnByCohort: [{ cohort: "2025-03", started: 8, ended: 2, churnRate: 0.25 }],
  })
  answer(getAnalyticsQuietMembers, {
    total: 2,
    rows: [quiet(1, { daysSince: 40 }), quiet(2, { lastCheckinAt: "2026-10-05T23:30:00Z" })],
  })
  answer(getAnalyticsTrialDays, {
    linkedSince: "2026-09-04",
    months: [
      trialMonth("2026-08", { requested: 8, requestedCame: 5, came: 6, bought: 3, tookMembership: 2, repeats: 1 }),
      trialMonth("2026-09", { came: 4, stillCounting: true }),
      trialMonth("2026-10", { requested: 2, stillCounting: true }),
    ],
  })
  answer(getAnalyticsDayPasses, {
    months: [
      { month: "2026-09", sold: 14, paid: 11, incomeHt: 352.94 },
      { month: "2026-10", sold: 2, paid: 0, incomeHt: 50.42 },
    ],
    regulars: [regular(1, { bought: 5, paidHt: 105.882, lastCheckinAt: "2026-10-05T23:30:00Z" }), regular(2)],
  })
  answer(getAnalyticsOpportunities, {
    months: [
      { month: "2026-09", arrived: 4, won: 0, lost: 2, open: 2 },
      { month: "2026-10", arrived: 19, won: 6, lost: 3, open: 10 },
    ],
    bySource: [{ source: "website", arrived: 15, won: 6 }, { source: null, arrived: 4, won: 0 }],
    byInterest: [{ interest: "free_day", arrived: 19, won: 6 }, { interest: "podcast_studio", arrived: 1, won: 0 }],
    hoursToFirstContact: 5.2, contactedCounted: 14, daysToWon: 8.8, wonCounted: 6,
  })
})
afterEach(() => vi.useRealTimers())

describe("the People tab", () => {
  it("pairs the half cards, so that none is left alone", async () => {
    expect(await layout(<PeopleTab period={running} />)).toEqual([
      ["Now", "wide"],
      ["Active memberships by plan", "half"],
      ["Ending in the next 30 days", "half"],
      ["How many memberships end", "half"],
      ["Quiet members (2)", "half"],
      ["Memberships started and ended", "half"],
      ["Trial days", "half"],
      ["Day passes", "half"],
      ["Regular day pass buyers", "half"],
    ])
  })

  it("keeps every card about now as it is when the period is another one", async () => {
    const before = await openPeople()
    vi.mocked(getAnalyticsMembershipMovement as unknown as (query: { from: string }) => Promise<unknown>).mockImplementation(
      async ({ from }) =>
        from === "2025-11-01"
          ? [movementMonth("2026-09", 5, 2, 12), movementMonth("2026-10", 1, 3, 11)]
          : [movementMonth("2025-01", 9, 0, 9)],
    )
    const after = await openPeople(over)
    for (const title of [
      "Now", "Active memberships by plan", "Ending in the next 30 days", "How many memberships end", "Quiet members (2)", "Regular day pass buyers",
    ]) {
      expect(after(title)).toBe(before(title))
    }
    expect(after("Memberships started and ended")).toContain(">+9</p>")
  })

  it("asks for the days of the period, and for what is now without them", async () => {
    await openPeople(over)
    const range = { from: "2025-01-01", to: "2025-12-31" }
    expect(getAnalyticsTrialDays).toHaveBeenCalledExactlyOnceWith(range)
    for (const [query] of vi.mocked(getAnalyticsDayPasses).mock.calls) expect(query).toEqual(range)
    expect(vi.mocked(getAnalyticsMembershipMovement).mock.calls.map(([query]) => query)).toEqual(
      expect.arrayContaining([range, { from: "2025-11-01", to: TODAY }]),
    )
    expect(getAnalyticsQuietMembers).toHaveBeenCalledExactlyOnceWith({ days: 14 })
    for (const [query] of vi.mocked(getAnalyticsMemberships).mock.calls) expect(query).toEqual({ expiringWithinDays: 30 })
    expect(memberStats).toHaveBeenCalledExactlyOnceWith(undefined, undefined, undefined, undefined)
    expect(membershipStats).toHaveBeenCalledExactlyOnceWith(undefined, undefined, undefined, undefined, undefined, "false")
  })

  it("says Now on each list about now", async () => {
    const card = await openPeople()
    for (const title of [
      "Active memberships by plan", "Ending in the next 30 days", "How many memberships end", "Quiet members (2)", "Regular day pass buyers",
    ]) {
      expect(card(title)).toContain(">Now</span>")
    }
  })

  it("counts in Now those the list of ending memberships names", async () => {
    const card = await openPeople()
    expect(card("Now")).toMatch(/Ending in 30 days<\/dt><dd[^>]*>1<\/dd>/)
    expect(cells(card("Ending in the next 30 days"))).toHaveLength(1)
  })

  it("draws the active memberships as counts, not money", async () => {
    const markup = (await openPeople())("Active memberships by plan")
    expect(shareRows(markup)).toEqual([["Full time", "12", "80%"], ["Flex", "3", "20%"]])
    expect(markup).not.toContain("TND")
  })

  it("lists who ends soon, and how many memberships of each month ended", async () => {
    const card = await openPeople()
    expect(cells(card("Ending in the next 30 days"))[0].slice(0, 2)).toEqual(["Person 1", "Flex"])
    expect(cells(card("Ending in the next 30 days"))[0][2]).toMatch(/^Sat,? 31 Oct 2026$/)
    expect(cells(card("How many memberships end"))).toEqual([["March 2025", "8", "2", "25%"]])
  })

  it("links each quiet person, and writes the day of the last check-in in the space's own zone", async () => {
    const markup = (await openPeople())("Quiet members (2)")
    expect(markup).toContain('href="/community/members/m1"')
    expect(markup).not.toContain("longest away")
    expect(markup).toContain("No visit for 14 days or more.")
    const [never, came] = cells(markup)
    expect(never).toEqual(["Person 1", "Full time", "Never", "40"])
    expect(came[2]).toMatch(/^Tue,? 6 Oct 2026$/)
  })

  it("says when only the 50 longest away are shown", async () => {
    answer(getAnalyticsQuietMembers, { total: 63, rows: Array.from({ length: 50 }, (_, i) => quiet(i)) })
    expect((await openPeople())("Quiet members (63)")).toContain("Showing the 50 longest away.")
  })

  it("writes the net change of each month and of the period", async () => {
    const markup = (await openPeople())("Memberships started and ended")
    expect(markup).toContain(">+1</p>")
    expect(markup).toContain(">6 started, 5 ended</p>")
    expect(cells(markup)).toEqual([
      ["September 2026", "5", "2", "+3", "12"],
      ["October 2026, so far", "1", "3", "-2", "11"],
    ])
  })

  it("keeps the months where nothing started or ended but some are active", async () => {
    answer(getAnalyticsMembershipMovement, [movementMonth("2026-10", 0, 0, 7)])
    const markup = (await openPeople())("Memberships started and ended")
    expect(cells(markup)).toEqual([["October 2026, so far", "0", "0", "0", "7"]])
  })

  it("writes each month of trial days in the order of the headers, and says which are still counting", async () => {
    const markup = (await openPeople())("Trial days")
    expect([...markup.matchAll(/<th .*?>([^<]*)<\/th>/g)].map(([, name]) => name)).toEqual([
      "Month", "Asked on the website", "Of those came", "Came on a trial day", "Bought within 30 days", "Took a membership",
      "Second trial days",
    ])
    expect(cells(markup)).toEqual([
      ["August 2026", "8", "5", "6", "3", "2", "1"],
      ["September 2026, still counting", "0", "0", "4", "0", "0", "0"],
      ["October 2026, so far, still counting", "2", "0", "0", "0", "0", "0"],
    ])
    expect(chart("Came on a trial day")).toEqual({
      unit: "count",
      legend: ["Came on a trial day", "Bought within 30 days"],
      rows: [
        { label: "Aug", longLabel: "August 2026", parts: [6, 3], unfinished: false },
        { label: "Sep", longLabel: "September 2026", parts: [4, 0], unfinished: false },
        { label: "Oct", longLabel: "October 2026, so far", parts: [0, 0], unfinished: true },
      ],
    })
  })

  it("keeps a month with requests nobody came for, with its table open", async () => {
    answer(getAnalyticsTrialDays, { linkedSince: null, months: [trialMonth("2026-08", { requested: 2 })] })
    const markup = (await openPeople())("Trial days")
    expect(cells(markup)).toEqual([["August 2026", "2", "0", "0", "0", "0", "0"]])
    expect(markup).not.toContain("<details")
  })

  it("adds up the day passes of the period", async () => {
    const markup = (await openPeople())("Day passes")
    expect(markup).toContain(">16 sold</p>")
    expect(markup).toContain(">11 paid, 403.36 TND HT</p>")
    expect(cells(markup)).toEqual([
      ["September 2026", "14", "11", "352.94 TND"],
      ["October 2026, so far", "2", "0", "50.42 TND"],
    ])
    expect(chart("Sold")).toEqual({
      unit: "count",
      legend: ["Sold"],
      rows: [
        { label: "Sep", longLabel: "September 2026", parts: [14], unfinished: false },
        { label: "Oct", longLabel: "October 2026, so far", parts: [2], unfinished: true },
      ],
    })
  })

  it("opens the list of day passes on the days it counted", async () => {
    const markup = (await openPeople())("Day passes")
    const [card, rows] = markup.split("<tbody").map((part) => [...part.matchAll(/href="([^"]*)"/g)].map(([, href]) => href))
    expect(card).toEqual(["/community/passes?from=2026-09-01&amp;to=2026-10-15"])
    // A month's own days: its row says how many of them were sold.
    expect(rows).toEqual([
      "/community/passes?from=2026-09-01&amp;to=2026-09-30",
      "/community/passes?from=2026-10-01&amp;to=2026-10-15",
    ])
  })

  it("goes by day in a single month, and links each day of passes to itself", async () => {
    const month = readPeriod("2026-09", "2026-09", TODAY)
    answer(getAnalyticsDayPasses, { months: [{ month: "2026-09-04", sold: 2, paid: 1, incomeHt: 20 }], regulars: [] })
    const markup = (await openPeople(month))("Day passes")
    const asked = { from: "2026-09-01", to: "2026-09-30", groupBy: "day" }
    expect(getAnalyticsTrialDays).toHaveBeenCalledExactlyOnceWith(asked)
    for (const [query] of vi.mocked(getAnalyticsDayPasses).mock.calls) expect(query).toEqual(asked)
    expect(vi.mocked(getAnalyticsMembershipMovement).mock.calls.map(([query]) => query)).toContainEqual(asked)
    expect(cells(markup)).toEqual([["4 September 2026", "2", "1", "20 TND"]])
    expect(markup).toContain('href="/community/passes?from=2026-09-04&amp;to=2026-09-04"')
    expect(chart("Sold")?.rows).toEqual([{ label: "4", longLabel: "4 September 2026", parts: [2], unfinished: false }])
  })

  it("lists who keeps buying day passes", async () => {
    const markup = (await openPeople())("Regular day pass buyers")
    expect(markup).toContain("in the last 30 days")
    expect(markup).toContain('href="/community/members/m1"')
    const [often, never] = cells(markup)
    expect(often.slice(0, 3)).toEqual(["Person 1", "5", "105.882 TND"])
    expect(often[3]).toMatch(/^Tue,? 6 Oct 2026$/)
    expect(never).toEqual(["Person 2", "3", "0 TND", "Never"])
  })

  it("says so when there is nothing to show, without bars or a table", async () => {
    answer(getAnalyticsMembershipMovement, [movementMonth("2026-10", 0, 0, 0)])
    answer(getAnalyticsMemberships, { activeByPlan: [], expiring: [], churnByCohort: [] })
    answer(getAnalyticsQuietMembers, { total: 0, rows: [] })
    answer(getAnalyticsTrialDays, { linkedSince: null, months: [trialMonth("2026-10", { stillCounting: true })] })
    answer(getAnalyticsDayPasses, { months: [{ month: "2026-10", sold: 0, paid: 0, incomeHt: 0 }], regulars: [] })
    const card = await openPeople()
    for (const [title, message] of [
      ["Active memberships by plan", "No active memberships."],
      ["Ending in the next 30 days", "None end in the next 30 days."],
      ["How many memberships end", "No memberships yet."],
      ["Quiet members (0)", "No member is quiet right now."],
      ["Memberships started and ended", "No memberships in this period."],
      ["Trial days", "Nobody asked for a trial day or came on one in this period."],
      ["Day passes", "No day passes in this period."],
      ["Regular day pass buyers", "Nobody bought three day passes in the last 30 days."],
    ]) {
      expect(card(title)).toContain(message)
      expect(card(title)).not.toMatch(/<table|aria-hidden|NaN/)
    }
    expect(card("Memberships started and ended")).toContain(">0</p>")
  })

  it.each([
    [["Active memberships by plan", "Ending in the next 30 days", "How many memberships end"], getAnalyticsMemberships],
    [["Quiet members"], getAnalyticsQuietMembers],
    [["Memberships started and ended"], getAnalyticsMembershipMovement],
    [["Trial days"], getAnalyticsTrialDays],
    [["Day passes", "Regular day pass buyers"], getAnalyticsDayPasses],
  ])("says that %s could not be loaded, never that it is empty, and keeps the others", async (titles, load) => {
    fail(load)
    const cards = await cardsOf(<PeopleTab period={running} />)
    for (const title of titles) {
      expect(cards.get(title)).toContain(FIGURES_FAILED)
      expect(cards.get(title)).not.toMatch(/<table|<p[^>]*font-extrabold/)
    }
    expect([...cards.values()].filter((markup) => markup.includes(FIGURES_FAILED))).toHaveLength(titles.length)
  })

  it("keeps the figures of now that did load", async () => {
    answer(memberStats, null)
    fail(getAnalyticsMembershipMovement)
    fail(getAnalyticsMemberships)
    const now = (await openPeople())("Now")
    expect(now.match(/could not be loaded/g)).toHaveLength(8)
    expect(now).toMatch(/Ending in 30 days<\/dt><dd[^>]*>–<\/dd><dd[^>]*>could not be loaded/)
    expect(now).toMatch(/New memberships<\/dt><dd[^>]*>5<\/dd>/)
  })
})

describe("the Opportunities tab", () => {
  it("leaves no half card alone", async () => {
    expect(await layout(<OpportunitiesTab period={running} />)).toEqual([
      ["Now", "wide"],
      ["Opportunities", "wide"],
      ["By source", "half"],
      ["What people ask for", "half"],
      ["How fast we answer", "wide"],
    ])
  })

  it("asks for the days of the period only, and keeps Now as it is", async () => {
    const before = await openOpportunities()
    vi.mocked(getAnalyticsOpportunities).mockClear()
    const after = await openOpportunities(over)
    for (const [query] of vi.mocked(getAnalyticsOpportunities).mock.calls) {
      expect(query).toEqual({ from: "2025-01-01", to: "2025-12-31" })
    }
    expect(after("Now")).toBe(before("Now"))
    expect(after("Now")).toContain("240 TND HT")
    expect(opportunityStats).toHaveBeenCalledWith(undefined, undefined, undefined, undefined, undefined)
  })

  it("adds up the months to the figure of the card", async () => {
    const markup = (await openOpportunities())("Opportunities")
    const rows = cells(markup)
    expect(rows).toEqual([
      ["September 2026", "4", "0", "2", "2", "0%"],
      ["October 2026, so far", "19", "6", "3", "10", "32%"],
    ])
    expect(markup).toContain(`>${rows.reduce((sum, row) => sum + Number(row[1]), 0)} arrived</p>`)
    expect(markup).toContain(">6 won, 5 lost</p>")
  })

  it("writes the sources and the interests with their share won", async () => {
    const card = await openOpportunities()
    expect(shareRows(card("By source"))).toEqual([["Website", "40% won", "15", "79%"], ["Not recorded", "0% won", "4", "21%"]])
    expect(shareRows(card("What people ask for"))).toEqual([
      ["Free trial day", "32% won", "19", "95%"],
      ["podcast_studio", "0% won", "1", "5%"],
    ])
  })

  it("says how fast opportunities are answered and won", async () => {
    const markup = (await openOpportunities())("How fast we answer")
    for (const text of [">5 hours<", ">over 14 opportunities<", ">9 days<", ">over 6 opportunities<"]) {
      expect(markup).toContain(text)
    }
  })

  it("is empty in plain words, without bars or a table", async () => {
    answer(getAnalyticsOpportunities, noOpportunities)
    const card = await openOpportunities()
    for (const title of ["Opportunities", "By source", "What people ask for", "How fast we answer"]) {
      expect(card(title)).toContain("No opportunity arrived in this period.")
      expect(card(title)).not.toMatch(/<table|aria-hidden|NaN|–/)
    }
  })

  it("says that the period could not be loaded, and keeps Now", async () => {
    fail(getAnalyticsOpportunities)
    const card = await openOpportunities()
    for (const title of ["Opportunities", "By source", "What people ask for", "How fast we answer"]) {
      expect(card(title)).toContain(FIGURES_FAILED)
      expect(card(title)).not.toMatch(/<table|No opportunity|<p[^>]*font-extrabold/)
    }
    expect(card("Now")).toContain("240 TND HT")
  })

  it("puts dashes in Now when its own figures did not load", async () => {
    answer(opportunityStats, null)
    const card = await openOpportunities()
    expect(card("Now").match(/could not be loaded/g)).toHaveLength(6)
    expect(card("Opportunities")).toContain("23 arrived")
  })
})
