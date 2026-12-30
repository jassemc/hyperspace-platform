import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { LOAD_FAILED } from "@/app/today/section"
import { getAnalyticsCollection, getAnalyticsIncome, getAnalyticsReceived, getAnalyticsRevenue } from "@/lib/service"
import { CollectionSection } from "./collection-section"
import { IncomeSection } from "./income-section"
import { IncomeSourcesSection } from "./income-sources-section"
import { ReceivedSection } from "./received-section"

vi.mock("@/lib/service", () => ({
  getAnalyticsCollection: vi.fn(),
  getAnalyticsIncome: vi.fn(),
  getAnalyticsReceived: vi.fn(),
  getAnalyticsRevenue: vi.fn(),
}))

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

describe("the Money blocks", () => {
  it("names the three ages of late invoices and draws a bar for each", async () => {
    answer(getAnalyticsCollection, { averageDaysToPay: 12.4, invoicesCounted: 38, late: late([3, 386.75], [0, 0], [1, 90]) })
    const markup = await html(CollectionSection)
    expect(markup).toContain("Paid after 12 days on average (38 invoices)")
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
