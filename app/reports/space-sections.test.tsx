import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LOAD_FAILED } from "@/app/today/section"
import { getAnalyticsOpenSpace, getAnalyticsRoomTypes } from "@/lib/service"
import { FIGURES_FAILED } from "./figures-text"
import { OpenSpaceSection } from "./open-space-section"
import { RoomTypesSection } from "./room-types-section"

vi.mock("@/lib/service", () => ({ getAnalyticsOpenSpace: vi.fn(), getAnalyticsRoomTypes: vi.fn() }))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))

const answer = (load: unknown, value: unknown) => vi.mocked(load as () => Promise<unknown>).mockResolvedValue(value)
const html = async (section: () => Promise<React.ReactElement>) => renderToStaticMarkup(await section())
/** The cells of the table's body, row by row, the row's own heading included. */
const cells = (markup: string) =>
  [...markup.split("<tbody")[1].split("</tbody>")[0].matchAll(/<tr.*?<\/tr>/g)].map(([row]) =>
    [...row.matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/g)].map(([, cell]) => cell.replace(/<[^>]+>/g, "")),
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

beforeEach(() => vi.clearAllMocks())
afterEach(() => vi.useRealTimers())

describe("open space by weekday and hour", () => {
  it("writes every average under its hour, on the open weekdays only", async () => {
    vi.useFakeTimers({ now: new Date("2026-10-15T09:00:00Z") })
    answer(getAnalyticsOpenSpace, openSpace())
    const markup = await html(OpenSpaceSection)
    expect(getAnalyticsOpenSpace).toHaveBeenCalledWith({ from: "2026-09-18", to: "2026-10-15" })
    expect([...markup.matchAll(/<th[^>]*scope="col"[^>]*>(.*?)<\/th>/g)].map(([, hour]) => hour)).toEqual([
      "Day", "09:00", "10:00", "11:00",
    ])
    expect(cells(markup)).toEqual([["Monday", "0", "1.3", "4"], ["Saturday", "6.8", "9", "12"]])
    expect(markup.match(/scope="row"/g)).toHaveLength(2)
    expect(markup.match(/bg-chart-1/g)).toHaveLength(5)
    const shadeOf = (figure: string) =>
      new RegExp(`<td[^>]*class="([^"]*)"[^>]*>${figure}</td>`).exec(markup)?.[1].split(" ") ?? []
    expect(shadeOf("1.3")).toContain("bg-chart-1/12")
    expect(shadeOf("9")).toEqual(expect.arrayContaining(["bg-chart-1", "text-primary-foreground"]))
    expect(markup).toContain("Reached all 9 seats on 4 of the last 30 open days. Busiest: Saturday.")
    expect(markup).toContain("Seats sold today: 7 of 9, held by memberships with daily access.")
    expect(markup).toContain("Everyone checked in during an hour counts, whatever they came for.")
  })

  it("draws no shade when there are no hot desks", async () => {
    answer(getAnalyticsOpenSpace, openSpace({ seats: 0, daysAtAllSeats: 0, seatsSoldToday: 0, peakShareThisMonth: null }))
    const markup = await html(OpenSpaceSection)
    expect(cells(markup)).toHaveLength(2)
    expect(markup).not.toContain("bg-chart-1")
    expect(markup).toContain("There are no hot desks")
    expect(markup).not.toContain("Seats sold today")
    expect(markup).not.toContain("darker")
  })

  it("is empty in plain words when nobody came", async () => {
    answer(getAnalyticsOpenSpace, openSpace({
      days: [{ weekday: "mon", average: [0, 0, 0] }], daysAtAllSeats: 0, busiestWeekday: null,
    }))
    const markup = await html(OpenSpaceSection)
    expect(markup).toContain("No check-ins in the last four weeks.")
    expect(markup).not.toContain("<table")
    expect(markup).not.toContain("darker")
    expect(markup).toContain("Seats sold today: 7 of 9")
  })
})

describe("rooms by type", () => {
  it("writes the hours, the share and the income of each type", async () => {
    vi.useFakeTimers({ now: new Date("2026-10-15T09:00:00Z") })
    answer(getAnalyticsRoomTypes, [
      roomType("Meeting Room", { blockedHours: 12, paidHours: 41.5, creditHours: 10, freeHours: 3.5, incomeHt: 830 }),
      roomType("Office", { rooms: 2, bookableHours: 0 }),
    ])
    const markup = await html(RoomTypesSection)
    expect(getAnalyticsRoomTypes).toHaveBeenCalledWith({ from: "2026-09-16", to: "2026-10-15" })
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
    expect(barWidths(await html(RoomTypesSection))).toEqual([1, 0, 2])
  })

  it("fills it with what was booked when that is more, so it never overflows", async () => {
    answer(getAnalyticsRoomTypes, [roomType("Office", { bookableHours: 10, paidHours: 15, creditHours: 5 })])
    const markup = await html(RoomTypesSection)
    expect(cells(markup)[0][4]).toBe("200%")
    expect(barWidths(markup)).toEqual([75, 25, 0])
  })

  it("has no bars when nothing was booked, and says so when there are no rooms", async () => {
    answer(getAnalyticsRoomTypes, [roomType("Office")])
    expect(await html(RoomTypesSection)).not.toContain('aria-hidden="true"')
    answer(getAnalyticsRoomTypes, [])
    expect(cells(await html(RoomTypesSection))).toEqual([["There is no room to book."]])
  })
})

it.each([
  ["Open space by weekday and hour", OpenSpaceSection, getAnalyticsOpenSpace, FIGURES_FAILED],
  ["Rooms by type", RoomTypesSection, getAnalyticsRoomTypes, LOAD_FAILED],
])("says that %s could not be loaded, never that it is empty", async (title, section, load, failed) => {
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.mocked(load as () => Promise<unknown>).mockRejectedValue(new Error("down"))
  const markup = await html(section)
  expect(markup).toContain(title)
  expect(markup.split(failed)).toHaveLength(2)
  expect(markup).not.toContain("<table")
  expect(markup).not.toContain("No check-ins")
})
