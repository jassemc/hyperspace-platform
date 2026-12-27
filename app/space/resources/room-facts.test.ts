import { describe, expect, it } from "vitest"
import type { ResourceRateDto } from "@/lib/service/HsService"
import { bookingLength, rateLine, roomNow } from "./room-facts"

const at = (time: string) => Date.parse(`2026-12-28T${time}:00Z`)
const block = (from: string, to: string) => ({ startMs: at(from), endMs: at(to) })
const day = (...blocks: ReturnType<typeof block>[]) => ({
  startMs: at("08:00"),
  endMs: at("18:00"),
  closed: false,
  timeZone: "UTC",
  blocks,
})

describe("roomNow", () => {
  it("says until when it is in use", () => {
    expect(roomNow(day(block("09:00", "11:00")), at("10:00"))).toBe("In use until 11:00")
  })

  it("reads bookings that follow each other as one", () => {
    expect(roomNow(day(block("11:00", "12:00"), block("09:00", "11:00")), at("10:00"))).toBe("In use until 12:00")
  })

  it("says until when it is free", () => {
    expect(roomNow(day(block("14:00", "15:00"), block("16:00", "17:00")), at("11:00"))).toBe("Free until 14:00")
  })

  it("is free for the rest of the day after the last booking", () => {
    expect(roomNow(day(block("09:00", "10:00")), at("10:00"))).toBe("Free for the rest of the day")
  })

  it("says nothing outside the hours of the day", () => {
    expect(roomNow(day(), at("07:00"))).toBeNull()
    expect(roomNow(day(), at("18:00"))).toBeNull()
    expect(roomNow({ ...day(), closed: true }, at("10:00"))).toBeNull()
  })
})

describe("bookingLength", () => {
  it.each([
    [30, 480, "30 min to 8 h"],
    [60, null, "1 h or more"],
    [null, 90, "Up to 1 h 30 min"],
    [60, 60, "1 h"],
    [null, null, null],
    [0, null, null],
  ])("%s to %s reads %s", (min, max, text) => {
    expect(bookingLength(min, max)).toBe(text)
  })
})

describe("rateLine", () => {
  const rate = { name: "Standard", intervalType: "half_day", priceHt: 80, isWeekendRate: false } as ResourceRateDto

  it("gives the price and what it is for", () => {
    expect(rateLine(rate)).toMatch(/^80.* per half day$/)
  })

  it("marks a weekend price", () => {
    expect(rateLine({ ...rate, isWeekendRate: true })).toMatch(/per half day, weekends$/)
  })

  it("does not say per for a price paid once", () => {
    expect(rateLine({ ...rate, intervalType: "once" })).toMatch(/ once$/)
  })
})
