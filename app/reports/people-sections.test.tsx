import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { LOAD_FAILED } from "@/app/today/section"
import { getAnalyticsMembershipMovement, getAnalyticsOpportunities, getAnalyticsQuietMembers } from "@/lib/service"
import { MovementSection } from "./movement-section"
import { OpportunitySections } from "./opportunity-sections"
import { QuietMembersSection } from "./quiet-members-section"

vi.mock("@/lib/service", () => ({
  getAnalyticsMembershipMovement: vi.fn(),
  getAnalyticsOpportunities: vi.fn(),
  getAnalyticsQuietMembers: vi.fn(),
}))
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

beforeEach(() => vi.clearAllMocks())

describe("memberships started and ended", () => {
  it("writes the net change of each month", async () => {
    answer(getAnalyticsMembershipMovement, [
      { month: "2026-09", started: 5, ended: 2, activeAtEnd: 12 },
      { month: "2026-10", started: 1, ended: 3, activeAtEnd: 11 },
    ])
    expect(tables(await html(MovementSection))).toEqual([
      [["September 2026", "5", "2", "+3", "12"], ["October 2026", "1", "3", "−2", "11"]],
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

describe("what becomes of opportunities", () => {
  it("writes the months, the sources, the interests and the two averages", async () => {
    answer(getAnalyticsOpportunities, {
      months: [{ month: "2026-10", arrived: 19, won: 6, lost: 3, open: 10 }],
      bySource: [{ source: "website", arrived: 15, won: 6 }, { source: null, arrived: 4, won: 0 }],
      byInterest: [{ interest: "free_day", arrived: 19, won: 6 }],
      hoursToFirstContact: 5.2, contactedCounted: 14, daysToWon: 8.8, wonCounted: 6,
    })
    const markup = await html(OpportunitySections)
    expect(tables(markup)).toEqual([
      [["October 2026", "19", "6", "3", "10", "32%"]],
      [["website", "15", "6", "40%"], ["Not recorded", "4", "0", "0%"]],
      [["Free trial day", "19", "6", "32%"]],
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

it.each([
  ["Memberships started and ended", MovementSection, getAnalyticsMembershipMovement, 1],
  ["Quiet members", QuietMembersSection, getAnalyticsQuietMembers, 1],
  ["How fast we answer", OpportunitySections, getAnalyticsOpportunities, 4],
])("says that %s could not be loaded, never that it is empty", async (title, section, load, blocks) => {
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.mocked(load as () => Promise<unknown>).mockRejectedValue(new Error("down"))
  const markup = await html(section)
  expect(markup).toContain(title)
  expect(markup.split(LOAD_FAILED)).toHaveLength(blocks + 1)
  expect(markup).not.toContain("<table")
})
