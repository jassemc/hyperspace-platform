import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LOAD_FAILED } from "@/app/today/section"
import {
  getAnalyticsMemberships,
  getAnalyticsDayPasses,
  getAnalyticsMembershipMovement,
  getAnalyticsOpportunities,
  getAnalyticsQuietMembers,
  getAnalyticsTrialDays,
} from "@/lib/service"
import { MonthBars, PairedBars } from "./bars"
import { DayPassesSection } from "./day-passes-section"
import { FIGURES_FAILED } from "./figures-text"
import { MembershipSection } from "./membership-section"
import { MovementSection } from "./movement-section"
import { OpportunitySections } from "./opportunity-sections"
import { QuietMembersSection } from "./quiet-members-section"
import { TrialDaysSection } from "./trial-days-section"

vi.mock("@/lib/service", () => ({
  getAnalyticsDayPasses: vi.fn(),
  getAnalyticsMembershipMovement: vi.fn(),
  getAnalyticsMemberships: vi.fn(),
  getAnalyticsOpportunities: vi.fn(),
  getAnalyticsQuietMembers: vi.fn(),
  getAnalyticsTrialDays: vi.fn(),
}))
// Drawn as they are, and what the month charts were given can be read.
vi.mock("./bars", async (importOriginal) => {
  const bars = await importOriginal<typeof import("./bars")>()
  return { ...bars, MonthBars: vi.fn(bars.MonthBars), PairedBars: vi.fn(bars.PairedBars) }
})
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))

const answer = (load: unknown, value: unknown) => vi.mocked(load as () => Promise<unknown>).mockResolvedValue(value)
const html = async (section: () => Promise<React.ReactElement>) => renderToStaticMarkup(await section())
/** The cells of each table's body, row by row. */
const tables = (markup: string) =>
  markup
    .split("<tbody")
    .slice(1)
    .map((table) =>
      [...table.split("</tbody>")[0].matchAll(/<tr.*?<\/tr>/g)].map(([row]) =>
        [...row.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(([, cell]) => cell.replace(/<[^>]+>/g, "")),
      ),
    )
const quiet = (id: number, figures: object = {}) => ({
  memberId: `m${id}`, memberName: `Person ${id}`, planName: "Full time", lastCheckinAt: null, daysSince: 20, ...figures,
})
const noOpportunities = {
  months: [{ month: "2026-10", arrived: 0, won: 0, lost: 0, open: 0 }],
  bySource: [], byInterest: [], hoursToFirstContact: null, contactedCounted: 0, daysToWon: null, wonCounted: 0,
}

const trialMonth = (month: string, figures: object = {}) => ({
  month, requested: 0, requestedCame: 0, came: 0, bought: 0, tookMembership: 0, repeats: 0, stillCounting: false, ...figures,
})
const inOctober = () => vi.useFakeTimers({ now: new Date("2026-10-15T09:00:00Z"), toFake: ["Date"] })
const regular = (id: number, figures: object = {}) => ({
  memberId: `m${id}`, memberName: `Person ${id}`, bought: 3, paidHt: 0, lastCheckinAt: null, ...figures,
})

beforeEach(() => vi.clearAllMocks())
afterEach(() => vi.useRealTimers())

describe("memberships started and ended", () => {
  it("writes the net change of each month", async () => {
    answer(getAnalyticsMembershipMovement, [
      { month: "2026-09", started: 5, ended: 2, activeAtEnd: 12 },
      { month: "2026-10", started: 1, ended: 3, activeAtEnd: 11 },
    ])
    expect(tables(await html(MovementSection))).toEqual([
      [["September 2026", "5", "2", "+3", "12"], ["October 2026", "1", "3", "-2", "11"]],
    ])
  })

  it("is empty without bars when there never was a membership", async () => {
    answer(getAnalyticsMembershipMovement, [{ month: "2026-10", started: 0, ended: 0, activeAtEnd: 0 }])
    const markup = await html(MovementSection)
    expect(tables(markup)).toEqual([[["No memberships in the last six months."]]])
    expect(markup).not.toContain('aria-hidden="true"')
  })
})

describe("quiet members", () => {
  it("links each person, and writes the day of the last check-in in the space's own zone", async () => {
    answer(getAnalyticsQuietMembers, {
      total: 2,
      rows: [quiet(1, { daysSince: 40 }), quiet(2, { lastCheckinAt: "2026-10-05T23:30:00Z" })],
    })
    const markup = await html(QuietMembersSection)
    expect(markup).toContain("Quiet members (2)")
    expect(markup).toContain('href="/community/members/m1"')
    expect(markup).not.toContain("longest away")
    expect(markup).toContain(
      "Days count from the last check-in, or from the start of the membership if that is later.",
    )
    const [[never, came]] = tables(markup)
    expect(never).toEqual(["Person 1", "Full time", "Never", "40"])
    expect(came[2]).toMatch(/^Tue,? 6 Oct 2026$/)
  })

  it("says when only the 50 longest away are shown", async () => {
    answer(getAnalyticsQuietMembers, { total: 63, rows: Array.from({ length: 50 }, (_, i) => quiet(i)) })
    const markup = await html(QuietMembersSection)
    expect(markup).toContain("Quiet members (63)")
    expect(markup).toContain("Showing the 50 longest away.")
  })

  it("says so when nobody is quiet", async () => {
    answer(getAnalyticsQuietMembers, { total: 0, rows: [] })
    expect(tables(await html(QuietMembersSection))).toEqual([[["No member is quiet right now."]]])
  })
})

describe("active memberships by plan", () => {
  it("draws counts, not money", async () => {
    answer(getAnalyticsMemberships, {
      activeByPlan: [{ planName: "Full time", activeCount: 12 }, { planName: "Flex", activeCount: 3 }],
      expiring: [],
      churnByCohort: [],
    })
    const markup = await html(MembershipSection)
    const [bars] = markup.split("<table")
    expect([...bars.matchAll(/tabular-nums">([^<]*)</g)].map(([, figure]) => figure)).toEqual(["12", "3"])
    expect(markup).not.toContain("TND")
  })
})

describe("what becomes of opportunities", () => {
  it("writes the months, the sources, the interests and the two averages", async () => {
    answer(getAnalyticsOpportunities, {
      months: [{ month: "2026-10", arrived: 19, won: 6, lost: 3, open: 10 }],
      bySource: [{ source: "website", arrived: 15, won: 6 }, { source: null, arrived: 4, won: 0 }],
      byInterest: [{ interest: "free_day", arrived: 19, won: 6 }, { interest: "podcast_studio", arrived: 1, won: 0 }],
      hoursToFirstContact: 5.2, contactedCounted: 14, daysToWon: 8.8, wonCounted: 6,
    })
    const markup = await html(OpportunitySections)
    expect(tables(markup)).toEqual([
      [["October 2026", "19", "6", "3", "10", "32%"]],
      [["Website", "15", "6", "40%"], ["Not recorded", "4", "0", "0%"]],
      [["Free trial day", "19", "6", "32%"], ["podcast_studio", "1", "0", "0%"]],
    ])
    expect(markup).toContain("40% won")
    expect(markup).not.toContain("TND")
    expect(markup).toContain("First contact after 5 hours on average (14 opportunities, counted since this was added)")
    expect(markup).toContain("Won after 9 days on average (6 opportunities)")
  })

  it("is empty in plain words, without bars", async () => {
    answer(getAnalyticsOpportunities, noOpportunities)
    const markup = await html(OpportunitySections)
    const none = [["No opportunity arrived in the last six months."]]
    expect(tables(markup)).toEqual([none, none, none])
    expect(markup).not.toContain('aria-hidden="true"')
    expect(markup).toContain("No opportunity has been answered since this was added.")
    expect(markup).toContain("No opportunity of the last six months has been won.")
  })
})

describe("trial days", () => {
  beforeEach(inOctober)

  it("writes each month in the order of the headers, and says which are still counting", async () => {
    answer(getAnalyticsTrialDays, {
      linkedSince: "2026-09-04",
      months: [
        trialMonth("2026-08", { requested: 8, requestedCame: 5, came: 6, bought: 3, tookMembership: 2, repeats: 1 }),
        trialMonth("2026-09", { came: 4, stillCounting: true }),
        trialMonth("2026-10", { requested: 2, stillCounting: true }),
      ],
    })
    const markup = await html(TrialDaysSection)
    expect([...markup.matchAll(/<th .*?>([^<]*)<\/th>/g)].map(([, name]) => name)).toEqual([
      "Month", "Asked on the website", "Of those came", "Came on a trial day", "Bought within 30 days", "Took a membership",
      "Second trial days",
    ])
    expect(tables(markup)).toEqual([
      [
        ["August 2026", "8", "5", "6", "3", "2", "1"],
        ["September 2026, still counting", "0", "0", "4", "0", "0", "0"],
        ["October 2026, still counting", "2", "0", "0", "0", "0", "0"],
      ],
    ])
    expect(markup).toContain('aria-hidden="true"')
    expect(vi.mocked(PairedBars).mock.lastCall?.[0]).toEqual({
      unit: "count",
      legend: ["Came on a trial day", "Bought within 30 days"],
      rows: [
        { label: "August 2026", first: 6, second: 3, unfinished: false },
        { label: "September 2026", first: 4, second: 0, unfinished: false },
        { label: "October 2026", first: 0, second: 0, unfinished: true },
      ],
    })
    expect(getAnalyticsTrialDays).toHaveBeenCalledWith({ from: "2026-05-01", to: "2026-10-15" })
  })

  const subtitle =
    "Counted when staff choose Trial day at check-in. A trial checked in as Visitor is missed."
  it.each([
    ["2026-09-04", `>${subtitle} Requests are linked to their trial day since 4 Sept 2026.<`],
    [null, `>${subtitle}<`],
  ])("says since when requests are linked: %s", async (linkedSince, text) => {
    answer(getAnalyticsTrialDays, { linkedSince, months: [trialMonth("2026-10", { came: 1 })] })
    expect(await html(TrialDaysSection)).toContain(text)
  })

  it("keeps a month with requests nobody came for", async () => {
    answer(getAnalyticsTrialDays, { linkedSince: null, months: [trialMonth("2026-08", { requested: 2 })] })
    expect(tables(await html(TrialDaysSection))).toEqual([[["August 2026", "2", "0", "0", "0", "0", "0"]]])
  })

  it("is empty without bars", async () => {
    answer(getAnalyticsTrialDays, { linkedSince: null, months: [trialMonth("2026-10", { stillCounting: true })] })
    const markup = await html(TrialDaysSection)
    expect(tables(markup)).toEqual([[["Nobody asked for a trial day or came on one in the last six months."]]])
    expect(markup).not.toContain('aria-hidden="true"')
  })
})

describe("day passes", () => {
  beforeEach(inOctober)

  it("writes the months, and who keeps buying", async () => {
    answer(getAnalyticsDayPasses, {
      months: [
        { month: "2026-09", sold: 14, paid: 11, incomeHt: 352.94 },
        { month: "2026-10", sold: 2, paid: 0, incomeHt: 50.42 },
      ],
      regulars: [regular(1, { bought: 5, paidHt: 105.882, lastCheckinAt: "2026-10-05T23:30:00Z" }), regular(2)],
    })
    const markup = await html(DayPassesSection)
    const [months, [often, never]] = tables(markup)
    expect(months).toEqual([
      ["September 2026", "14", "11", "352.94 TND"],
      ["October 2026, so far", "2", "0", "50.42 TND"],
    ])
    expect(vi.mocked(MonthBars).mock.lastCall?.[0]).toEqual({
      unit: "count",
      legend: "Sold",
      rows: [
        { label: "September 2026", value: 14, unfinished: false },
        { label: "October 2026", value: 2, unfinished: true },
      ],
    })
    expect(markup.match(/href="\/community\/passes"/g)).toHaveLength(2)
    expect(markup).toContain("Buying day passes often (2)")
    expect(markup).toContain('href="/community/members/m1"')
    expect(often.slice(0, 3)).toEqual(["Person 1", "5", "105.882 TND"])
    expect(often[3]).toMatch(/^Tue,? 6 Oct 2026$/)
    expect(never).toEqual(["Person 2", "3", "0 TND", "Never"])
  })

  it("is empty in plain words, without bars", async () => {
    answer(getAnalyticsDayPasses, { months: [{ month: "2026-10", sold: 0, paid: 0, incomeHt: 0 }], regulars: [] })
    const markup = await html(DayPassesSection)
    expect(tables(markup)).toEqual([
      [["No day passes in the last six months."]],
      [["Nobody bought three day passes in the last 30 days."]],
    ])
    expect(markup).toContain("Buying day passes often (0)")
    expect(markup).not.toContain('aria-hidden="true"')
  })
})

it.each([
  ["Trial days", TrialDaysSection, getAnalyticsTrialDays, 1],
  ["Buying day passes often", DayPassesSection, getAnalyticsDayPasses, 2],
  ["Memberships started and ended", MovementSection, getAnalyticsMembershipMovement, 1],
  ["Quiet members", QuietMembersSection, getAnalyticsQuietMembers, 1],
  ["How fast we answer", OpportunitySections, getAnalyticsOpportunities, 3],
])("says that %s could not be loaded, never that it is empty", async (title, section, load, blocks) => {
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.mocked(load as () => Promise<unknown>).mockRejectedValue(new Error("down"))
  const markup = await html(section)
  expect(markup).toContain(title)
  expect(markup.split(LOAD_FAILED)).toHaveLength(blocks + 1)
  expect(markup.includes(FIGURES_FAILED)).toBe(section === OpportunitySections)
  expect(markup).not.toContain("<table")
})
