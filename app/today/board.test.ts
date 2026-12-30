import { describe, expect, it } from "vitest"
import type { BookingCalendarDto, BookingDto, CalendarBlockDto } from "@/lib/service/HsService"
import { buildBoard, nextBookings, orderRequests, requestWhen, currentRequest } from "./board"

const TUNIS = "Africa/Tunis" // UTC+1, no summer time
const DAY = "2026-12-28"
const at = (time: string, day = DAY) => new Date(`${day}T${time}:00+01:00`).toISOString()

const block = (over: Partial<CalendarBlockDto> = {}): CalendarBlockDto => ({
  bookingId: "b1",
  startsAt: at("10:00"),
  endsAt: at("11:00"),
  status: "confirmed",
  title: null,
  customerName: "Atlas Studio",
  source: "staff",
  arrivedAt: null,
  unpaidTtc: 0,
  ...over,
})

function calendar(
  blocks: CalendarBlockDto[],
  windows = [{ open: "09:00", close: "18:00" }],
  closures: BookingCalendarDto["resources"][number]["closures"] = [],
): BookingCalendarDto {
  return {
    from: at("00:00"),
    to: at("00:00", "2026-12-29"),
    timezone: TUNIS,
    resources: [
      {
        resource: { id: "r1", name: "Carthage Room" },
        days: [{ date: DAY, windows }],
        blocks,
        closures,
      },
    ],
  } as unknown as BookingCalendarDto
}

const span = (board: ReturnType<typeof buildBoard>) =>
  [board.startMs, board.endMs].map((ms) => new Date(ms).toISOString())

describe("buildBoard", () => {
  it("cuts a closure of several days to the hours drawn, and leaves out another day's", () => {
    const closure = (id: string, startsAt: string, endsAt: string) => ({ id, startsAt, endsAt, reason: "New carpet" })
    const board = buildBoard(
      calendar([], undefined, [closure("long", at("00:00", "2026-12-20"), at("12:00")), closure("later", at("08:00", "2026-12-29"), at("12:00", "2026-12-29"))]),
      DAY,
    )
    expect(board.rooms[0].closures).toEqual([
      { id: "long", reason: "New carpet", startMs: Date.parse(at("09:00")), endMs: Date.parse(at("12:00")) },
    ])
  })

  it("covers opening hours and places a booking in them", () => {
    const board = buildBoard(calendar([block()]), DAY)

    expect(span(board)).toEqual([at("09:00"), at("18:00")])
    expect(board.hours).toHaveLength(9)
    expect(board.closed).toBe(false)
    expect(board.rooms[0].name).toBe("Carthage Room")
    expect(board.rooms[0].blocks[0].left).toBeCloseTo(100 / 9)
    expect(board.rooms[0].blocks[0].width).toBeCloseTo(100 / 9)
  })

  it("widens to whole hours for a booking outside opening hours", () => {
    const board = buildBoard(
      calendar([block({ startsAt: at("07:30"), endsAt: at("08:30") }), block({ startsAt: at("18:00"), endsAt: at("19:15") })]),
      DAY,
    )

    expect(span(board)).toEqual([at("07:00"), at("20:00")])
  })

  it("says closed when no room opens, and still shows a booking", () => {
    const board = buildBoard(calendar([block()], []), DAY)

    expect(board.closed).toBe(true)
    expect(board.rooms[0].blocks).toHaveLength(1)
    expect(span(board)).toEqual([at("10:00"), at("11:00")])
  })

  it("has a day to draw when closed and empty", () => {
    expect(span(buildBoard(calendar([], []), DAY))).toEqual([at("09:00"), at("18:00")])
  })

  it("reads a closing time of midnight as the end of the day", () => {
    const board = buildBoard(calendar([], [{ open: "08:00", close: "00:00" }]), DAY)

    expect(span(board)).toEqual([at("08:00"), at("00:00", "2026-12-29")])
  })

  it("cuts a booking that runs past midnight at the end of today", () => {
    const board = buildBoard(calendar([block({ startsAt: at("22:00"), endsAt: at("02:00", "2026-12-29") })]), DAY)

    expect(board.endMs).toBe(new Date(at("00:00", "2026-12-29")).getTime())
  })

  it("leaves out cancelled bookings and no-shows: they free the room", () => {
    const board = buildBoard(calendar([block({ status: "cancelled" }), block({ status: "no_show" })]), DAY)

    expect(board.rooms[0].blocks).toEqual([])
  })

  it("marks a pending booking as waiting and names it by customer, then title", () => {
    const board = buildBoard(
      calendar([
        block({ status: "pending" }),
        block({ customerName: null, title: "Board meeting" }),
        block({ customerName: null }),
      ]),
      DAY,
    )

    expect(board.rooms[0].blocks.map((b) => [b.name, b.waiting])).toEqual([
      ["Atlas Studio", true],
      ["Board meeting", false],
      ["Booking", false],
    ])
  })
})

describe("unpaid", () => {
  it("marks a block with something left to pay", () => {
    const board = buildBoard(
      calendar([block({ unpaidTtc: 150 }), block({ unpaidTtc: 0, arrivedAt: at("10:05") })]),
      DAY,
    )

    expect(board.rooms[0].blocks.map((b) => [b.unpaid, b.arrived])).toEqual([
      [true, false],
      [false, true],
    ])
  })
})

describe("nextBookings", () => {
  it("gives the next five that have not ended, soonest first", () => {
    const hours = ["15:00", "09:00", "12:00", "13:00", "14:00", "16:00", "17:00"]
    const board = buildBoard(
      calendar(
        hours.map((h, i) =>
          block({ bookingId: String(i), startsAt: at(h), endsAt: at(h.replace(":00", ":45")) }),
        ),
      ),
      DAY,
    )

    const next = nextBookings(board, new Date(at("12:30")).getTime())

    expect(next.map((b) => new Date(b.startMs).toISOString())).toEqual(
      ["12:00", "13:00", "14:00", "15:00", "16:00"].map((h) => at(h)),
    )
    expect(next[0].room).toBe("Carthage Room")
  })
})

const request = (startsAt: string, over: Partial<BookingDto> = {}) =>
  ({ id: startsAt, startsAt, endsAt: startsAt, createdAt: startsAt, ...over }) as BookingDto

describe("orderRequests", () => {
  it("puts the soonest start first, passed ones included", () => {
    const rows = [at("13:00"), at("09:00"), at("09:00", "2026-12-30")].map((s) => request(s))

    expect(orderRequests(rows).map((r) => r.startsAt)).toEqual([
      at("09:00"),
      at("13:00"),
      at("09:00", "2026-12-30"),
    ])
  })
})

describe("requestWhen", () => {
  const when = (from: string, to: string) => requestWhen({ startsAt: from, endsAt: to }, DAY, TUNIS)

  it("names today and tomorrow, and dates the rest", () => {
    expect(when(at("13:00"), at("14:30"))).toBe("Today, 13:00 to 14:30")
    expect(when(at("09:00", "2026-12-29"), at("11:00", "2026-12-29"))).toBe("Tomorrow, 09:00 to 11:00")
    expect(when(at("09:00", "2027-01-04"), at("11:00", "2027-01-04"))).toBe("Mon 4 Jan, 09:00 to 11:00")
  })
})

describe("currentRequest", () => {
  const [first, second, third] = ["a", "b", "c"].map((id) => ({ id }))

  it("starts with the first request", () => {
    expect(currentRequest([first, second], null, null)).toBe(first)
  })

  it("follows the one that was picked, and moves on once it is answered", () => {
    expect(currentRequest([first, second], "b", null)).toBe(second)
    expect(currentRequest([first], "b", null)).toBe(first)
  })

  it("keeps the one being answered when a refresh brings an earlier request", () => {
    expect(currentRequest([third, first], null, first)).toBe(first)
  })

  it("keeps the one being answered when a refresh drops it or fails", () => {
    expect(currentRequest([second], null, first)).toBe(first)
    expect(currentRequest([], null, first)).toBe(first)
    expect(currentRequest(null, null, first)).toBe(first)
  })
})
