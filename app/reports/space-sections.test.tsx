import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { bookingStats } from "@/app/booking/bookings/stats"
import { getAnalyticsOccupancy, getAnalyticsOpenSpace, getAnalyticsRoomTypes } from "@/lib/service"
import { noLocationYet } from "@/lib/locations"
import { FIGURES_FAILED } from "./figures-text"
import { readPeriod } from "./report-period"
import { SpaceTab } from "./space-tab"
import { cardsOf, cells } from "./tab-markup"

vi.mock("@/lib/service", () => ({
  getAnalyticsOccupancy: vi.fn(),
  getAnalyticsOpenSpace: vi.fn(),
  getAnalyticsRoomTypes: vi.fn(),
}))
vi.mock("@/app/booking/bookings/stats", async () => ({
  ...(await import("@/app/booking/bookings/totals")),
  bookingStats: vi.fn(),
}))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis", noLocationYet: vi.fn() }))

const TODAY = "2026-10-15"
const running = readPeriod("2026-09", "2026-10", TODAY)
const over = readPeriod("2025-01", "2025-12", TODAY)

const answer = (load: unknown, value: unknown) => vi.mocked(load as () => Promise<unknown>).mockResolvedValue(value)
const fail = (load: unknown) => vi.mocked(load as () => Promise<unknown>).mockRejectedValue(new Error("down"))
const openSpaceTab = async (period = running) => {
  const cards = await cardsOf(<SpaceTab period={period} />)
  return (title: string) => {
    const markup = cards.get(title)
    if (!markup) throw new Error(`No card "${title}" among ${[...cards.keys()].join(", ")}`)
    return markup
  }
}

const GRID = "Open space by weekday and hour"
const ROOMS = "Rooms by type"
const PEOPLE = "People in the space"

/** The rows of the hour grid, the weekday included. */
const gridRows = (markup: string) =>
  [...(markup.split("<tbody")[1] ?? "").matchAll(/<tr.*?<\/tr>/g)].map(([row]) =>
    [...row.matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/g)].map(([, cell]) => cell),
  )
const barWidths = (markup: string) =>
  [...markup.matchAll(/style="width:([\d.]+)%"/g)].map(([, width]) => Number(width))
const openSpace = (figures: object = {}) => ({
  seats: 9,
  hours: [9, 10, 11],
  days: [{ weekday: "mon", average: [0, 1.3, 4] }, { weekday: "sat", average: [6.8, 9, 12] }],
  daysAtAllSeats: 4, openDaysCounted: 30, busiestWeekday: "sat", peakShareThisMonth: 1, seatsSoldToday: 7,
  ...figures,
})
const roomType = (name: string, figures: object = {}) => ({
  resourceTypeId: name, name, rooms: 1, bookableHours: 220, blockedHours: 0,
  paidHours: 0, creditHours: 0, freeHours: 0, incomeHt: 0, ...figures,
})
const day = (date: string, concurrent: number, totalCheckins: number, capacity = 9) => ({
  bucket: `${date}T00:00:00.000Z`, concurrent, capacity, occupancyRate: capacity && concurrent / capacity, totalCheckins,
})

const at = (today: string) => vi.setSystemTime(new Date(`${today}T09:00:00Z`))

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ["Date"] })
  at(TODAY)
  vi.spyOn(console, "warn").mockImplementation(() => {})
  answer(noLocationYet, false)
  answer(getAnalyticsOpenSpace, openSpace())
  answer(getAnalyticsRoomTypes, [roomType("Office", { paidHours: 22 })])
  answer(getAnalyticsOccupancy, [day("2026-09-07", 3, 5), day("2026-09-08", 6, 4), day("2026-10-14", 12, 1200)])
  answer(bookingStats, {
    total: 42, bookedValueHt: 0, byStatus: [], bySource: [], byResource: [],
    byWeek: [{ week: "2026-10-12", created: 6, starting: 8, bookedValueHt: 0 }],
  })
})
afterEach(() => vi.useRealTimers())

describe("the Space tab", () => {
  it("shows its cards in order, each across the page", async () => {
    const cards = await cardsOf(<SpaceTab period={running} />)
    expect([...cards.keys()]).toEqual(["Now", GRID, ROOMS, PEOPLE])
    for (const markup of cards.values()) expect(markup).toContain("xl:col-span-2")
  })

  it("asks for the days of the period up to yesterday", async () => {
    await openSpaceTab()
    const range = { from: "2026-09-01", to: "2026-10-14" }
    // The Now card and the grid: `cache` makes it one on a server, and remembers nothing here.
    const asked = vi.mocked(getAnalyticsOpenSpace).mock.calls
    expect(asked).toHaveLength(2)
    for (const [query] of asked) expect(query).toEqual(range)
    expect(getAnalyticsRoomTypes).toHaveBeenCalledExactlyOnceWith(range)
    expect(getAnalyticsOccupancy).toHaveBeenCalledExactlyOnceWith({
      from: "2026-08-31T23:00:00.000Z", to: "2026-10-14T22:59:59.999Z", granularity: "day",
    })
  })

  it("asks for a period that is over to its last day", async () => {
    await openSpaceTab(over)
    expect(getAnalyticsRoomTypes).toHaveBeenCalledExactlyOnceWith({ from: "2025-01-01", to: "2025-12-31" })
  })

  it.each([
    ["one month", "2026-09", "2026-09", "2026-08-31T23:00:00.000Z", "2026-09-30T22:59:59.999Z"],
    ["several months", "2025-01", "2025-12", "2024-12-31T23:00:00.000Z", "2025-12-31T22:59:59.999Z"],
    ["the running month", "2026-10", "2026-10", "2026-09-30T23:00:00.000Z", "2026-10-14T22:59:59.999Z"],
  ])("asks for the people of %s from the first to the last instant of its days in Tunis", async (_, first, last, from, to) => {
    await openSpaceTab(readPeriod(first, last, TODAY))
    expect(getAnalyticsOccupancy).toHaveBeenCalledExactlyOnceWith({ from, to, granularity: "day" })
  })

  it("never speaks of the last weeks or days", async () => {
    for (const markup of (await cardsOf(<SpaceTab period={running} />)).values()) expect(markup).not.toMatch(/last (four|28|30)/i)
  })

  it("asks nothing for a period without a finished day, and still shows Now", async () => {
    at("2026-10-01")
    const card = await openSpaceTab(readPeriod("2026-10", "2026-10", "2026-10-01"))
    expect(getAnalyticsOpenSpace).toHaveBeenCalledExactlyOnceWith({ from: "2026-09-30", to: "2026-09-30" })
    expect(getAnalyticsRoomTypes).not.toHaveBeenCalled()
    expect(getAnalyticsOccupancy).not.toHaveBeenCalled()
    for (const title of [GRID, PEOPLE]) expect(card(title)).toContain("No check-ins in this period.")
    expect(card(ROOMS)).toContain("No day of this period is over yet.")
    for (const title of [GRID, ROOMS, PEOPLE]) expect(card(title)).not.toMatch(/<table|font-extrabold tracking-tight tabular-nums/)
    expect(card("Now")).toContain("7 of 9")
  })
})

describe("Now", () => {
  it("has the seats sold today and the bookings, whatever the period", async () => {
    const now = (await openSpaceTab())("Now")
    expect(now).toMatch(/Seats sold today<\/dt><dd[^>]*>7 of 9<\/dd>/)
    expect(now).toMatch(/Fullest hour this month<\/dt><dd[^>]*>100%<\/dd><dd[^>]*>of the hot desks</)
    expect(now).toMatch(/Bookings<\/dt><dd[^>]*>42<\/dd>/)
    expect([...now.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map(([, title]) => title)).toEqual(["Open space", "Bookings"])
    expect((await openSpaceTab(over))("Now")).toBe(now)
  })

  it("says so when there are no hot desks", async () => {
    answer(getAnalyticsOpenSpace, openSpace({ seats: 0, seatsSoldToday: 0, peakShareThisMonth: null }))
    const now = (await openSpaceTab())("Now")
    expect(now).toMatch(/Seats sold today<\/dt><dd[^>]*>–<\/dd><dd[^>]*>no hot desks yet</)
    expect(now).toMatch(/Fullest hour this month<\/dt><dd[^>]*>–<\/dd><dd[^>]*>no hot desks</)
  })

  it("keeps the figures that did load", async () => {
    fail(getAnalyticsOpenSpace)
    const now = (await openSpaceTab())("Now")
    expect(now.match(/could not be loaded/g)).toHaveLength(2)
    expect(now).toMatch(/Bookings<\/dt><dd[^>]*>42<\/dd>/)
    answer(getAnalyticsOpenSpace, openSpace())
    answer(bookingStats, null)
    const other = (await openSpaceTab())("Now")
    expect(other.match(/could not be loaded/g)).toHaveLength(6)
    expect(other).toContain("7 of 9")
  })
})

describe("open space by weekday and hour", () => {
  it("writes every average under its hour, on the open weekdays only", async () => {
    const markup = (await openSpaceTab())(GRID)
    expect([...markup.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/g)].map(([, hour]) => hour)).toEqual([
      "Day", "09:00", "10:00", "11:00",
    ])
    expect(gridRows(markup)).toEqual([["Monday", "0", "1.3", "4"], ["Saturday", "6.8", "9", "12"]])
    expect(markup.match(/scope="row"/g)).toHaveLength(2)
    expect(markup.match(/bg-chart-1/g)).toHaveLength(5)
    const shadeOf = (figure: string) =>
      new RegExp(`<td[^>]*class="([^"]*)"[^>]*>${figure}</td>`).exec(markup)?.[1].split(" ") ?? []
    expect(shadeOf("1.3")).toContain("bg-chart-1/12")
    expect(shadeOf("9")).toEqual(expect.arrayContaining(["bg-chart-1", "text-primary-foreground"]))
    expect(markup).toContain("Reached all 9 seats on 4 of the 30 open days counted. Busiest: Saturday.")
  })

  it("draws no shade when there are no hot desks", async () => {
    answer(getAnalyticsOpenSpace, openSpace({ seats: 0, daysAtAllSeats: 0, seatsSoldToday: 0, peakShareThisMonth: null }))
    const markup = (await openSpaceTab())(GRID)
    expect(gridRows(markup)).toHaveLength(2)
    expect(markup).not.toContain("bg-chart-1")
    expect(markup).toContain("There are no hot desks")
    expect(markup).not.toContain("darker")
  })

  const nobody = { days: [{ weekday: "mon", average: [0, 0, 0] }], daysAtAllSeats: 0, busiestWeekday: null }
  const OUTSIDE_HOURS = "Nobody was checked in during opening hours in this period."

  it("is empty in plain words when nobody came", async () => {
    answer(getAnalyticsOpenSpace, openSpace(nobody))
    answer(getAnalyticsOccupancy, [day("2026-09-07", 0, 0)])
    const card = await openSpaceTab()
    for (const title of [GRID, PEOPLE]) expect(card(title)).toContain("No check-ins in this period.")
    expect(card(GRID)).not.toMatch(/<table|darker|Reached|opening hours/)
  })

  it("does not deny the check-ins that all fell outside opening hours", async () => {
    answer(getAnalyticsOpenSpace, openSpace(nobody))
    const card = await openSpaceTab()
    expect(card(GRID)).toContain(OUTSIDE_HOURS)
    expect(card(GRID)).not.toMatch(/<table|darker|Reached|No check-ins/)
    expect(card(PEOPLE)).toContain(">1,209 check-ins</p>")
  })

  it("claims no more than the grid knows when the check-ins could not be loaded", async () => {
    answer(getAnalyticsOpenSpace, openSpace(nobody))
    fail(getAnalyticsOccupancy)
    const card = await openSpaceTab()
    expect(card(GRID)).toContain(OUTSIDE_HOURS)
    expect(card(PEOPLE)).toContain(FIGURES_FAILED)
  })

  it("is not empty when so few came over a long period that every average rounds to zero", async () => {
    answer(getAnalyticsOpenSpace, openSpace({
      days: [{ weekday: "mon", average: [0, 0, 0] }], daysAtAllSeats: 0, busiestWeekday: "mon",
    }))
    const markup = (await openSpaceTab())(GRID)
    expect(markup).not.toContain("No check-ins")
    expect(gridRows(markup)).toEqual([["Monday", "0", "0", "0"]])
  })
})

describe("rooms by type", () => {
  it("writes the hours, the share and the income of each type", async () => {
    answer(getAnalyticsRoomTypes, [
      roomType("Meeting Room", { blockedHours: 12, paidHours: 41.5, creditHours: 10, freeHours: 3.5, incomeHt: 830 }),
      roomType("Office", { rooms: 2, bookableHours: 0 }),
    ])
    const markup = (await openSpaceTab())(ROOMS)
    expect([...markup.matchAll(/<th .*?>([^<]*)<\/th>/g)].map(([, name]) => name)).toEqual([
      "Type", "Rooms", "Booked hours", "Bookable hours", "Share used", "Paid", "Credits", "Free", "Income HT",
    ])
    expect(cells(markup)).toEqual([
      ["Meeting Room", "1", "55", "220 (12 blocked)", "25%", "41.5", "10", "3.5", "830 TND"],
      ["Office", "2", "0", "0", "–", "0", "0", "0", "0 TND"],
    ])
  })

  it("fills the bar with the bookable hours, so a room hardly used has a short one", async () => {
    answer(getAnalyticsRoomTypes, [roomType("Office", { bookableHours: 200, paidHours: 2, freeHours: 4 })])
    expect(barWidths((await openSpaceTab())(ROOMS))).toEqual([1, 2])
  })

  it.each([[10, "100%"], [0, "–"]])("never overflows when more was booked than the %d hours bookable", async (bookableHours, share) => {
    answer(getAnalyticsRoomTypes, [roomType("Office", { bookableHours, paidHours: 15, creditHours: 5 })])
    const markup = (await openSpaceTab())(ROOMS)
    expect(cells(markup)[0][4]).toBe(share)
    expect(barWidths(markup)).toEqual([75, 25])
  })

  it("leaves the table open when nothing was booked, and says so when there are no rooms", async () => {
    answer(getAnalyticsRoomTypes, [roomType("Office")])
    expect((await openSpaceTab())(ROOMS)).not.toMatch(/aria-hidden="true"|<details/)
    answer(getAnalyticsRoomTypes, [])
    const none = (await openSpaceTab())(ROOMS)
    expect(none).toContain("There is no room to book.")
    expect(none).not.toContain("<table")
  })
})

describe("people in the space", () => {
  it("has a row for each month, and the check-ins of all of them", async () => {
    const markup = (await openSpaceTab())(PEOPLE)
    expect([...markup.matchAll(/<th .*?>([^<]*)<\/th>/g)].map(([, name]) => name)).toEqual([
      "Month", "Check-ins", "Busiest day", "Most at once", "Share of the hot desks",
    ])
    const [september, october] = cells(markup)
    expect(september).toEqual(["September 2026", "9", expect.stringMatching(/^Tue,? 8 Sept 2026$/), "6", "67%"])
    expect(october).toEqual(["October 2026, so far", "1,200", expect.stringMatching(/^Wed,? 14 Oct 2026$/), "12", "100%"])
    expect(markup).toContain(">1,209 check-ins</p>")
  })

  it("has a row for each finished day of a single month", async () => {
    const markup = (await openSpaceTab(readPeriod("2026-10", "2026-10", TODAY)))(PEOPLE)
    expect([...markup.matchAll(/<th .*?>([^<]*)<\/th>/g)].map(([, name]) => name)).toEqual([
      "Day", "Check-ins", "Most at once", "Share of the hot desks",
    ])
    expect(cells(markup)).toHaveLength(14)
    expect(cells(markup)[13]).toEqual(["14 October 2026", "1,200", "12", "100%"])
  })

  it("puts a dash where there is no busiest day or no hot desk", async () => {
    answer(getAnalyticsOccupancy, [day("2026-10-14", 1, 1, 0)])
    const markup = (await openSpaceTab())(PEOPLE)
    expect(cells(markup)[0]).toEqual(["September 2026", "0", "–", "0", "–"])
    expect(cells(markup)[1][4]).toBe("–")
    expect(markup).toContain(">1 check-in</p>")
  })

  it("leaves out the running month on its first day", async () => {
    at("2026-10-01")
    const card = await openSpaceTab(readPeriod("2026-09", "2026-10", "2026-10-01"))
    expect(cells(card(PEOPLE)).map(([month]) => month)).toEqual(["September 2026"])
  })

  it("is empty in plain words when nobody came", async () => {
    answer(getAnalyticsOccupancy, [day("2026-09-07", 0, 0)])
    const markup = (await openSpaceTab())(PEOPLE)
    expect(markup).toContain("No check-ins in this period.")
    expect(markup).not.toMatch(/<table|NaN/)
  })
})

it.each([
  [GRID, getAnalyticsOpenSpace],
  [ROOMS, getAnalyticsRoomTypes],
  [PEOPLE, getAnalyticsOccupancy],
])("says that %s could not be loaded, never that it is empty, and keeps the others", async (title, load) => {
  fail(load)
  const cards = await cardsOf(<SpaceTab period={running} />)
  expect(cards.get(title)).toContain(FIGURES_FAILED)
  expect(cards.get(title)).not.toMatch(/<table|No check-ins|font-extrabold tracking-tight tabular-nums/)
  expect([...cards.values()].filter((markup) => markup.includes(FIGURES_FAILED))).toHaveLength(1)
})

it("leads to the locations when there is none yet, instead of speaking of a failure", async () => {
  for (const load of [getAnalyticsOpenSpace, getAnalyticsRoomTypes, getAnalyticsOccupancy]) fail(load)
  answer(noLocationYet, true)
  const card = await openSpaceTab()
  for (const title of [GRID, ROOMS, PEOPLE]) {
    expect(card(title)).toContain("No location yet.")
    expect(card(title)).toContain('href="/settings/locations"')
    expect(card(title)).not.toContain(FIGURES_FAILED)
  }
  expect(card("Now").match(/no location yet, add one/g)).toHaveLength(2)
  expect(card("Now").match(/href="\/settings\/locations"/g)).toHaveLength(2)
  expect(card("Now")).not.toContain("could not be loaded")
})

it("does not ask about the locations when everything loaded", async () => {
  await openSpaceTab()
  expect(noLocationYet).not.toHaveBeenCalled()
})
