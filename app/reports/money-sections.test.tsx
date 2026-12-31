import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getAnalyticsCollection, getAnalyticsIncome, getAnalyticsReceived, getAnalyticsRevenue } from "@/lib/service"
import { FIGURES_FAILED } from "./figures-text"
import { MoneyTab } from "./money-tab"
import { readPeriod } from "./report-period"
import { cardsOf, cells, shareRows } from "./tab-markup"

vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))
vi.mock("@/lib/service", () => ({
  getAnalyticsCollection: vi.fn(),
  getAnalyticsIncome: vi.fn(),
  getAnalyticsReceived: vi.fn(),
  getAnalyticsRevenue: vi.fn(),
}))

const TODAY = "2026-10-15"
const running = readPeriod("2026-09", "2026-10", TODAY)
const over = readPeriod("2025-09", "2025-10", TODAY)

const answer = (load: unknown, value: unknown) => vi.mocked(load as () => Promise<unknown>).mockResolvedValue(value)
const fail = (load: unknown) => vi.mocked(load as () => Promise<unknown>).mockRejectedValue(new Error("down"))
const open = async (period = running) => {
  const cards = await cardsOf(<MoneyTab period={period} />)
  return (title: string) => {
    const markup = cards.get(title)
    if (!markup) throw new Error(`No card "${title}" among ${[...cards.keys()].join(", ")}`)
    return markup
  }
}

const received = (month: string, figures: object = {}) => ({
  month, cash: 0, card: 0, check: 0, virement: 0, refundedTtc: 0, receivedTtc: 0, withheldTtc: 0, ...figures,
})
const bucket = (name: string, totalHt: number) => ({ bucket: name, totalHt, totalVat: 19, totalTtc: totalHt + 19, chargeCount: 2 })
const revenue = (byPlan: unknown[], byMonth: unknown[]) =>
  vi.mocked(getAnalyticsRevenue as unknown as (query: { groupBy: string }) => Promise<unknown>).mockImplementation(
    async ({ groupBy }) => (groupBy === "plan" ? byPlan : byMonth),
  )
const late = (...counts: [number, number][]) =>
  (["1-30", "31-60", "61+"] as const).map((age, i) => ({ age, count: counts[i][0], owedTtc: counts[i][1] }))

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ now: new Date(`${TODAY}T09:00:00Z`), toFake: ["Date"] })
  vi.spyOn(console, "warn").mockImplementation(() => {})
  answer(getAnalyticsReceived, [
    received("2026-09", { cash: 100.1, receivedTtc: 100.1 }),
    received("2026-10", { cash: 20, refundedTtc: 50.2, receivedTtc: -30.2 }),
  ])
  answer(getAnalyticsIncome, {
    recurringNowHt: 6150,
    activeRecurring: 27,
    months: [
      { month: "2026-09", recurringHt: 600, oneOffHt: 200 },
      { month: "2026-10", recurringHt: 450.5, oneOffHt: -50 },
    ],
  })
  answer(getAnalyticsCollection, { averageDaysToPay: 12.4, invoicesCounted: 38, late: late([3, 386.75], [0, 0], [1, 90]) })
  revenue([bucket("booking", 100), bucket("one_off", -50), bucket("Full time", 300)], [bucket("2026-10", 100)])
})

afterEach(() => vi.useRealTimers())

describe("the Money tab", () => {
  it("pairs the half cards, so that none is left alone before a wide one", async () => {
    const cards = await cardsOf(<MoneyTab period={running} />)
    expect([...cards].map(([title, markup]) => [title, markup.includes("xl:col-span-2") ? "wide" : "half"])).toEqual([
      ["Now", "wide"],
      ["Received", "half"],
      ["Recurring and one-off income", "half"],
      ["Late invoices by age", "half"],
      ["Days to pay", "half"],
      ["Where the income comes from", "wide"],
      ["Charges", "wide"],
    ])
  })

  it("asks for the days of the period only", async () => {
    await open()
    const range = { from: "2026-09-01", to: "2026-10-15" }
    for (const load of [getAnalyticsReceived, getAnalyticsIncome, getAnalyticsCollection]) {
      const asked = vi.mocked(load).mock.calls.map(([query]) => query)
      expect(asked).toContainEqual(range)
      // The line under the recurring income of Now is always of the last 12 months.
      if (load === getAnalyticsIncome) expect(asked).toContainEqual({ from: "2025-11-01", to: TODAY })
      else for (const query of asked) expect(query).toEqual(range)
    }
    expect(vi.mocked(getAnalyticsRevenue).mock.calls.map(([query]) => query)).toEqual([
      { ...range, groupBy: "plan" },
      { ...range, groupBy: "month" },
    ])
  })

  it("says what comes in and what is late now", async () => {
    const now = (await open())("Now")
    for (const text of ["6,150 TND HT", "a month", "476.75 TND TTC", "4 invoices"]) {
      expect(now).toContain(text)
    }
    expect(now).toContain('href="/billing/invoices?status=overdue"')
  })

  it("keeps the two cards about now as they are when only the figures of the period change", async () => {
    const before = await open()
    vi.mocked(getAnalyticsIncome as unknown as (query: { from: string }) => Promise<unknown>).mockImplementation(async ({ from }) => ({
      recurringNowHt: 6150,
      activeRecurring: 27,
      months: from === "2025-11-01"
        ? [{ month: "2026-09", recurringHt: 600, oneOffHt: 200 }, { month: "2026-10", recurringHt: 450.5, oneOffHt: -50 }]
        : [{ month: "2025-09", recurringHt: 9, oneOffHt: 9 }],
    }))
    answer(getAnalyticsCollection, { averageDaysToPay: 80, invoicesCounted: 2, late: late([3, 386.75], [0, 0], [1, 90]) })
    const after = await open(over)
    expect(after("Now")).toBe(before("Now"))
    expect(after("Late invoices by age")).toBe(before("Late invoices by age"))
    expect(after("Days to pay")).not.toBe(before("Days to pay"))
  })

  it("names the three ages of late invoices and the share of each", async () => {
    const markup = (await open())("Late invoices by age")
    expect(markup).toContain(">Now</span>")
    expect(shareRows(markup)).toEqual([
      ["1 to 30 days", "3 invoices", "386.75 TND", "81%"],
      ["31 to 60 days", "0 invoices", "0 TND", "0%"],
      ["More than 60 days", "1 invoice", "90 TND", "19%"],
    ])
  })

  it("adds up what was received to the figure of the card", async () => {
    const markup = (await open())("Received")
    const rows = cells(markup)
    expect(rows).toEqual([
      ["September 2026", "100.1 TND", "0 TND", "0 TND", "0 TND", "0 TND", "100.1 TND", "0 TND"],
      ["October 2026, so far", "20 TND", "0 TND", "0 TND", "0 TND", "50.2 TND", "-30.2 TND", "0 TND"],
    ])
    const column = rows.reduce((sum, row) => sum + parseFloat(row[6]), 0)
    expect(markup).toContain(`>${Math.round(column * 1000) / 1000} TND TTC</p>`)
    expect(markup).toContain('href="/billing/payments?month=2026-10"')
    expect(markup).toContain('href="/billing/payments?from=2026-09-01&amp;to=2026-10-15"')
  })

  it("draws a figure below zero, and keeps its table", async () => {
    answer(getAnalyticsReceived, [received("2026-10", { cash: 20, refundedTtc: 50, receivedTtc: -30 })])
    const markup = (await open())("Received")
    expect(cells(markup)).toHaveLength(1)
  })

  it("adds up a month and gives its recurring share, and the same for the period", async () => {
    const markup = (await open())("Recurring and one-off income")
    expect(cells(markup)).toEqual([
      ["September 2026", "600 TND", "200 TND", "800 TND", "75%"],
      ["October 2026, so far", "450.5 TND", "-50 TND", "400.5 TND", "100%"],
    ])
    expect(markup).toContain(">1,200.5 TND HT</p>")
    expect(markup).toContain(">88% recurring</p>")
  })

  it("puts the largest source first and gives no share to one below zero", async () => {
    const markup = (await open())("Where the income comes from")
    expect(shareRows(markup)).toEqual([
      ["Full time", "2 charges", "300 TND", "75%"],
      ["Room bookings", "2 charges", "100 TND", "25%"],
      ["One-off charges", "2 charges", "-50 TND", "0%"],
    ])
  })

  it("says how long the invoices paid in the period took", async () => {
    const markup = (await open())("Days to pay")
    expect(markup).toContain("12 days on average")
    expect(markup).toContain(">38 invoices</p>")
    expect(markup).not.toMatch(/<table|aria-hidden/)
  })

  it("marks the running month among the charges, and keeps a month without any", async () => {
    expect(cells((await open())("Charges"))).toEqual([
      ["September 2026", "0 TND", "0 TND", "0 TND", "0"],
      ["October 2026, so far", "100 TND", "19 TND", "119 TND", "2"],
    ])
  })

  it("goes by day in a single month: what is asked, the rows and their links", async () => {
    answer(getAnalyticsReceived, [received("2026-09-01", { cash: 5, receivedTtc: 5 }), received("2026-09-02")])
    revenue([], [bucket("2026-09-02", 100)])
    const card = await open(readPeriod("2026-09", "2026-09", TODAY))
    const range = { from: "2026-09-01", to: "2026-09-30" }
    for (const load of [getAnalyticsReceived, getAnalyticsIncome]) {
      expect(vi.mocked(load).mock.calls.map(([query]) => query)).toContainEqual({ ...range, groupBy: "day" })
    }
    expect(vi.mocked(getAnalyticsRevenue).mock.calls.map(([query]) => query)).toContainEqual({ ...range, groupBy: "day" })
    expect(cells(card("Received")).map(([day]) => day)).toEqual(["1 September 2026", "2 September 2026"])
    expect(card("Received")).toContain('href="/billing/payments?from=2026-09-01&amp;to=2026-09-01"')
    expect(card("Received")).toContain(">Day</th>")
    expect(cells(card("Charges"))).toHaveLength(30)
    expect(cells(card("Charges"))[1]).toEqual(["2 September 2026", "100 TND", "19 TND", "119 TND", "2"])
  })

  it("says so far nowhere in a period that is over", async () => {
    answer(getAnalyticsReceived, [received("2025-10", { cash: 5, receivedTtc: 5 })])
    revenue([], [bucket("2025-10", 100)])
    const card = await open(over)
    expect(cells(card("Received"))[0][0]).toBe("October 2025")
    expect(cells(card("Charges")).map(([month]) => month)).toEqual(["September 2025", "October 2025"])
    expect(card("Received") + card("Charges")).not.toContain("so far")
  })

  it("says so when there is nothing to show, without bars or a table", async () => {
    answer(getAnalyticsReceived, [received("2026-10")])
    answer(getAnalyticsIncome, { recurringNowHt: 0, activeRecurring: 0, months: [{ month: "2026-10", recurringHt: 0, oneOffHt: 0 }] })
    revenue([], [])
    answer(getAnalyticsCollection, { averageDaysToPay: null, invoicesCounted: 0, late: late([0, 0], [0, 0], [0, 0]) })
    const card = await open()
    for (const [title, message] of [
      ["Late invoices by age", "No invoice is late."],
      ["Received", "Nothing received in this period."],
      ["Recurring and one-off income", "No income in this period."],
      ["Where the income comes from", "No income in this period."],
      ["Days to pay", "No invoice was fully paid in this period."],
      ["Charges", "No charges in this period."],
    ]) {
      expect(card(title)).toContain(message)
      expect(card(title)).not.toMatch(/<table|aria-hidden|NaN|–/)
    }
    expect(card("Received")).toContain(">0 TND TTC</p>")
  })

  it("keeps the other cards when getting paid cannot be loaded", async () => {
    fail(getAnalyticsCollection)
    const card = await open()
    expect(card("Late invoices by age")).toContain(FIGURES_FAILED)
    expect(card("Days to pay")).toContain(FIGURES_FAILED)
    expect(card("Now")).toContain("6,150 TND HT")
    expect(card("Now")).toContain("could not be loaded")
    expect(card("Received")).toContain("69.9 TND TTC")
    expect(card("Received")).not.toContain(FIGURES_FAILED)
  })

  it("still says what is late now when the income cannot be loaded", async () => {
    fail(getAnalyticsIncome)
    const now = (await open())("Now")
    expect(now).toMatch(/Recurring income<\/dt><dd[^>]*>–<\/dd><dd[^>]*>could not be loaded<\/dd>/)
    expect(now).toContain("476.75 TND TTC")
    expect(now).toContain("4 invoices")
    expect(now.match(/could not be loaded/g)).toHaveLength(1)
  })

  it.each([
    [["Received"], getAnalyticsReceived],
    [["Recurring and one-off income"], getAnalyticsIncome],
    [["Where the income comes from", "Charges"], getAnalyticsRevenue],
  ])("says that %s could not be loaded, never that it is empty or zero", async (titles, load) => {
    fail(load)
    const card = await open()
    for (const title of titles) {
      expect(card(title)).toContain(FIGURES_FAILED)
      expect(card(title)).not.toMatch(/<table|in this period|>0 TND/)
    }
    expect(card("Days to pay")).toContain("12 days on average")
  })
})
