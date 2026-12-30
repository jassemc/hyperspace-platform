import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LOAD_FAILED } from "@/app/today/section"
import { getAnalyticsCollection, getAnalyticsIncome, getAnalyticsReceived, getAnalyticsRevenue } from "@/lib/service"
import { CollectionSection } from "./collection-section"
import { IncomeSection } from "./income-section"
import { IncomeSourcesSection } from "./income-sources-section"
import { ReceivedSection } from "./received-section"
import { RevenueSection } from "./revenue-section"

vi.mock("@/lib/service", () => ({
  getAnalyticsCollection: vi.fn(),
  getAnalyticsIncome: vi.fn(),
  getAnalyticsReceived: vi.fn(),
  getAnalyticsRevenue: vi.fn(),
}))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))

const answer = (load: unknown, value: unknown) => vi.mocked(load as () => Promise<unknown>).mockResolvedValue(value)
const html = async (section: () => Promise<React.ReactElement>) => renderToStaticMarkup(await section())
/** The cells of the table's body, row by row. */
const cells = (markup: string) =>
  [...markup.split("<tbody")[1].matchAll(/<tr.*?<\/tr>/g)].map(([row]) =>
    [...row.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(([, cell]) => cell.replace(/<[^>]+>/g, "")),
  )
const month = (figures: object) => ({
  month: "2026-10", cash: 0, card: 0, check: 0, virement: 0, refundedTtc: 0, receivedTtc: 0, withheldTtc: 0, ...figures,
})
const late = (...counts: [number, number][]) =>
  (["1-30", "31-60", "61+"] as const).map((age, i) => ({ age, count: counts[i][0], owedTtc: counts[i][1] }))

beforeEach(() => vi.clearAllMocks())
afterEach(() => vi.useRealTimers())

describe("the Money blocks", () => {
  it("names the three ages of late invoices and draws a bar for each", async () => {
    answer(getAnalyticsCollection, { averageDaysToPay: 12.4, invoicesCounted: 38, late: late([3, 386.75], [0, 0], [1, 90]) })
    const markup = await html(CollectionSection)
    expect(markup).toContain("Paid after 12 days on average (38 invoices paid in the last six months)")
    expect(cells(markup)).toEqual([
      ["1 to 30 days", "3", "386.75 TND"],
      ["31 to 60 days", "0", "0 TND"],
      ["More than 60 days", "1", "90 TND"],
    ])
    expect(markup.match(/<li/g)).toHaveLength(3)
  })

  it("writes a month with more given back than paid below zero, and links it to its payments", async () => {
    answer(getAnalyticsReceived, [month({ cash: 20, refundedTtc: 50, receivedTtc: -30 })])
    const markup = await html(ReceivedSection)
    expect(cells(markup)).toEqual([
      ["October 2026", "20 TND", "0 TND", "0 TND", "0 TND", "50 TND", "-30 TND", "0 TND"],
    ])
    expect(markup).toContain('href="/billing/payments?month=2026-10"')
    expect(markup).not.toContain('aria-hidden="true"')
    expect(markup).toContain("Each way of paying is shown before refunds.")
  })

  it("adds up a month, gives its recurring share, and opens with what comes in now", async () => {
    vi.useFakeTimers({ now: new Date("2026-10-15T09:00:00Z"), toFake: ["Date"] })
    answer(getAnalyticsIncome, {
      recurringNowHt: 6150,
      activeRecurring: 27,
      months: [
        { month: "2026-09", recurringHt: 600, oneOffHt: 200 },
        { month: "2026-10", recurringHt: 450.5, oneOffHt: -50 },
      ],
    })
    const markup = await html(IncomeSection)
    expect(cells(markup)).toEqual([
      ["September 2026", "600 TND", "200 TND", "800 TND", "75%"],
      ["October 2026, so far", "450.5 TND", "-50 TND", "400.5 TND", "100%"],
    ])
    const figure = markup.indexOf("Recurring income now: 6,150 TND HT a month, from 27 memberships")
    expect(figure).toBeGreaterThan(markup.indexOf("<h3"))
    expect(markup.indexOf("Charges by the month they were made")).toBeGreaterThan(figure)
    expect(markup).toContain("A month with more given back than charged shows no one-off bar.")
    expect(getAnalyticsIncome).toHaveBeenCalledWith({ from: "2026-05-01", to: "2026-10-15" })
  })

  it("marks the running month among the charges, and keeps a month without any", async () => {
    vi.useFakeTimers({ now: new Date("2026-10-15T09:00:00Z"), toFake: ["Date"] })
    answer(getAnalyticsRevenue, [{ bucket: "2026-10", totalHt: 100, totalVat: 19, totalTtc: 119, chargeCount: 2 }])
    const rows = cells(await html(RevenueSection))
    expect(rows).toHaveLength(6)
    expect(rows.slice(-2)).toEqual([
      ["September 2026", "0 TND", "0 TND", "0 TND", "0"],
      ["October 2026, so far", "100 TND", "19 TND", "119 TND", "2"],
    ])
  })

  it("puts the largest source first and gives no share to one below zero", async () => {
    const bucket = (name: string, totalHt: number) => ({ bucket: name, totalHt, totalVat: 0, totalTtc: totalHt, chargeCount: 2 })
    answer(getAnalyticsRevenue, [bucket("booking", 100), bucket("one_off", -50), bucket("Full time", 300)])
    expect(cells(await html(IncomeSourcesSection))).toEqual([
      ["Full time", "300 TND", "75%", "2"],
      ["Room bookings", "100 TND", "25%", "2"],
      ["One-off charges", "-50 TND", "0%", "2"],
    ])
  })

  it("says so when there is nothing to show, without bars", async () => {
    answer(getAnalyticsReceived, [month({})])
    answer(getAnalyticsIncome, { recurringNowHt: 0, activeRecurring: 0, months: [{ month: "2026-10", recurringHt: 0, oneOffHt: 0 }] })
    answer(getAnalyticsRevenue, [])
    answer(getAnalyticsCollection, { averageDaysToPay: null, invoicesCounted: 0, late: late([0, 0], [0, 0], [0, 0]) })
    const markups = await Promise.all([ReceivedSection, IncomeSection, IncomeSourcesSection, CollectionSection].map(html))
    expect(markups.map((markup) => cells(markup))).toEqual([
      [["Nothing received in the last six months."]],
      [["No income in the last six months."]],
      [["No income in the last six months."]],
      [["No invoice is late."]],
    ])
    expect(markups.join()).not.toContain('aria-hidden="true"')
    expect(markups[3]).toContain("No invoice was fully paid in the last six months.")
  })

  it.each([
    ["Received by month", ReceivedSection, getAnalyticsReceived],
    ["Recurring and one-off income", IncomeSection, getAnalyticsIncome],
    ["Where income comes from", IncomeSourcesSection, getAnalyticsRevenue],
    ["Getting paid", CollectionSection, getAnalyticsCollection],
  ])("says that %s could not be loaded, never that it is empty", async (title, section, load) => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
    vi.mocked(load as () => Promise<unknown>).mockRejectedValue(new Error("down"))
    const markup = await html(section)
    expect(markup).toContain(title)
    expect(markup).toContain(LOAD_FAILED)
    expect(markup).not.toContain("<table")
  })
})
