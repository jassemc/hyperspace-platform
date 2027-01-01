import { describe, expect, it } from "vitest"
import type { ResourceRateDto } from "@/lib/service/HsService"
import { bookingLength, daysAhead, freeTimes, hoursBefore, priceTiles, roomNow } from "./room-facts"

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

describe("priceTiles", () => {
  const rate = (intervalType: string, priceHt: number, isWeekendRate = false) =>
    ({ id: `${intervalType}${isWeekendRate}`, name: "Standard", intervalType, priceHt, vatRate: 19, isWeekendRate }) as ResourceRateDto

  it("has one for each length, the shortest first, with the weekend price under the normal one", () => {
    expect(priceTiles([rate("once", 9), rate("day", 200), rate("hour", 50, true), rate("half_day", 120), rate("hour", 35)])).toEqual([
      { id: "hour", label: "Per hour", price: "41.65 TND TTC", ht: "35 TND HT", note: "59.5 TND TTC on weekends" },
      { id: "half_day", label: "Per half day", price: "142.8 TND TTC", ht: "120 TND HT", note: null },
      { id: "day", label: "Per day", price: "238 TND TTC", ht: "200 TND HT", note: null },
      { id: "once", label: "One-off", price: "10.71 TND TTC", ht: "9 TND HT", note: null },
    ])
  })

  it("says so when a length is only sold on weekends", () => {
    expect(priceTiles([rate("day", 200, true)])).toEqual([
      { id: "day", label: "Per day", price: "238 TND TTC", ht: "200 TND HT", note: "Weekends only" },
    ])
  })
})

describe("freeTimes", () => {
  const open = [block("09:00", "18:00")]

  it("lists what is left between the bookings", () => {
    expect(freeTimes(open, [block("12:00", "13:00"), block("09:30", "11:00")], at("08:00"))).toEqual([
      block("09:00", "09:30"),
      block("11:00", "12:00"),
      block("13:00", "18:00"),
    ])
  })

  it("starts from now", () => {
    expect(freeTimes(open, [block("09:30", "11:00")], at("14:20"))).toEqual([block("14:20", "18:00")])
    expect(freeTimes(open, [], at("18:00"))).toEqual([])
  })

  it("leaves out the hours it is closed, such as lunch", () => {
    expect(freeTimes([block("09:00", "13:00"), block("14:00", "18:00")], [block("12:00", "15:00")], at("08:00"))).toEqual([
      block("09:00", "12:00"),
      block("15:00", "18:00"),
    ])
  })

  it("reads bookings that overlap as one", () => {
    expect(freeTimes(open, [block("09:00", "12:00"), block("10:00", "11:00")], at("08:00"))).toEqual([block("12:00", "18:00")])
  })

  it("leaves out what is too short to book", () => {
    expect(freeTimes(open, [block("09:30", "17:00")], at("08:00"), 60)).toEqual([block("17:00", "18:00")])
  })
})

describe("hoursBefore and daysAhead", () => {
  it("counts in days from two days on", () => {
    expect([1, 24, 48, 50, 168].map(hoursBefore)).toEqual(["1 hour", "24 hours", "2 days", "50 hours", "7 days"])
    expect([1, 30].map(daysAhead)).toEqual(["1 day", "30 days"])
  })
})
