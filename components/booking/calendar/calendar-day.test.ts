import { describe, expect, it } from "vitest"
import type { BookingCalendarDto, CalendarBlockDto } from "@/lib/service/HsService"
import { bookingAt, buildDay, findRooms, moreLabel, startAt } from "./calendar-day"

const TUNIS = "Africa/Tunis" // UTC+1, no summer time
const DAY = "2026-12-28"
const ms = (time: string, day = DAY) => Date.parse(`${day}T${time}:00+01:00`)
const iso = (time: string, day = DAY) => new Date(ms(time, day)).toISOString()
const LONG_AGO = ms("00:00", "2026-12-01")

const booking = (from: string, to: string): CalendarBlockDto => ({
  bookingId: `${from}-${to}`,
  startsAt: iso(from),
  endsAt: iso(to),
  status: "confirmed",
  title: null,
  customerName: "Atlas Studio",
  source: "staff",
  arrivedAt: null,
  unpaidTtc: 0,
})

function room(
  blocks: CalendarBlockDto[] = [],
  { windows = [{ open: "09:00", close: "19:00" }], min = null as number | null, max = null as number | null, now = LONG_AGO, closed = [] as [string, string][] } = {},
) {
  const calendar = {
    from: iso("00:00"),
    to: iso("00:00", "2026-12-29"),
    timezone: TUNIS,
    resources: [
      {
        resource: { id: "r1", name: "Carthage Room", capacity: 8, minDurationMin: min, maxDurationMin: max },
        days: [{ date: DAY, windows }],
        blocks,
        closures: closed.map(([from, to]) => ({ id: from, startsAt: iso(from), endsAt: iso(to), reason: "New carpet" })),
      },
    ],
  } as unknown as BookingCalendarDto
  return buildDay(calendar, DAY, now).rooms[0]
}

const times = (spans: { startMs: number; endMs: number }[]) =>
  spans.map(({ startMs, endMs }) =>
    [startMs, endMs].map((at) => new Date(at + 3_600_000).toISOString().slice(11, 16)).join("-"),
  )

describe("buildDay", () => {
  it("offers the time around the bookings", () => {
    expect(times(room([booking("10:00", "11:30"), booking("13:00", "14:30")]).free)).toEqual([
      "09:00-10:00",
      "11:30-13:00",
      "14:30-19:00",
    ])
  })

  it("offers nothing while the room is out of use", () => {
    const blocked = room([booking("10:00", "11:00")], { closed: [["11:00", "15:00"]] })
    expect(times(blocked.free)).toEqual(["09:00-10:00", "15:00-19:00"])
    expect(findRooms([blocked], { startMs: ms("12:00"), endMs: ms("13:00") }).free).toEqual([])
    expect(findRooms([blocked], { startMs: ms("15:00"), endMs: ms("16:00") }).free).toHaveLength(1)
  })

  it("leaves out a gap under an hour", () => {
    expect(times(room([booking("09:30", "12:00"), booking("12:30", "18:30")]).free)).toEqual([])
  })

  it("leaves out a gap shorter than the room can be booked for", () => {
    expect(times(room([booking("11:00", "19:00")], { min: 180 }).free)).toEqual([])
  })

  it("offers nothing that has started more than 15 minutes ago", () => {
    expect(times(room([], { now: ms("10:10") }).free)).toEqual(["10:00-19:00"])
    expect(times(room([], { now: ms("10:20") }).free)).toEqual(["10:30-19:00"])
    expect(room([], { now: ms("08:00", "2026-12-29") }).free).toEqual([])
  })

  it("starts on the half hour after a booking that ends between two", () => {
    expect(times(room([booking("09:00", "10:45")]).free)).toEqual(["11:00-19:00"])
  })

  it("knows the closed time inside the hours drawn", () => {
    expect(times(room([booking("07:30", "08:30")], { windows: [{ open: "09:00", close: "12:00" }, { open: "14:00", close: "19:00" }] }).closed)).toEqual([
      "07:00-09:00",
      "12:00-14:00",
    ])
  })

  it("is closed and has nothing free without opening hours", () => {
    const closed = room([], { windows: [] })
    expect(closed.opens).toBe(false)
    expect(closed.free).toEqual([])
  })

  it("reads a closing time of midnight as the end of the day", () => {
    expect(times(room([], { windows: [{ open: "20:00", close: "00:00" }] }).free)).toEqual(["20:00-00:00"])
  })
})

describe("startAt", () => {
  it("takes the half hour under the pointer", () => {
    const { free, needsMin } = room([booking("09:00", "11:00")])
    expect(startAt(free[0], ms("13:50"), needsMin)).toBe(ms("13:30"))
  })

  it("stays far enough from the end to fit the booking", () => {
    const { free, needsMin } = room([], { min: 120 })
    expect(startAt(free[0], ms("18:50"), needsMin)).toBe(ms("17:00"))
    expect(startAt(free[0], ms("06:00"), needsMin)).toBe(ms("09:00"))
  })
})

describe("bookingAt", () => {
  it("proposes an hour, or what the room asks for", () => {
    expect(times([bookingAt(room(), ms("10:00"))])).toEqual(["10:00-11:00"])
    expect(times([bookingAt(room([], { min: 120 }), ms("10:00"))])).toEqual(["10:00-12:00"])
    expect(times([bookingAt(room([], { max: 30 }), ms("10:00"))])).toEqual(["10:00-10:30"])
  })
})

describe("moreLabel", () => {
  it("says how many of the hidden ones wait for an answer", () => {
    expect(moreLabel([{ waiting: false }, { waiting: false }])).toBe("2 more")
    expect(moreLabel([{ waiting: true }, { waiting: false }])).toBe("2 more, 1 waiting")
  })
})

describe("findRooms", () => {
  const busy = room([booking("10:00", "11:00")])
  const find = (one: typeof busy, from: string, to: string) => {
    const { free, otherLength } = findRooms([one], { startMs: ms(from), endMs: ms(to) })
    return free.length ? "free" : otherLength.length ? "other length" : "taken"
  }

  it("lets a booking end as the next one starts", () => {
    expect(find(busy, "09:00", "10:00")).toBe("free")
    expect(find(busy, "11:00", "19:00")).toBe("free")
  })

  it("leaves out a room that is taken, closed or partly closed", () => {
    expect(find(busy, "10:30", "11:30")).toBe("taken")
    expect(find(busy, "18:30", "19:30")).toBe("taken")
    expect(find(room([], { windows: [] }), "10:00", "11:00")).toBe("taken")
  })

  it("keeps apart a room that is free but not booked for that long", () => {
    expect(find(room([], { min: 120 }), "10:00", "11:00")).toBe("other length")
    expect(find(room([], { max: 60 }), "10:00", "12:00")).toBe("other length")
    expect(find(room([], { max: 60 }), "10:00", "11:00")).toBe("free")
  })
})
