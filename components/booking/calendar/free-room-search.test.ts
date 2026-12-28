import { describe, expect, it } from "vitest"
import { firstSearch, lengthLimits, withFrom } from "./free-room-search"

const at = (time: string) => Date.parse(`2026-12-28T${time}:00+01:00`)
const day = { startMs: at("09:00"), endMs: at("19:00"), timeZone: "Africa/Tunis" }

describe("firstSearch", () => {
  it("starts with the next hour while the day is running", () => {
    expect(firstSearch(day, at("10:10"))).toEqual({ from: "10:30", to: "11:30" })
  })

  it("starts with the first hour of another day", () => {
    expect(firstSearch(day, at("07:00"))).toEqual({ from: "09:00", to: "10:00" })
  })

  it("never runs past midnight", () => {
    expect(firstSearch({ ...day, endMs: at("23:59") }, at("23:45"))).toEqual({ from: "22:30", to: "23:30" })
  })
})

describe("withFrom", () => {
  it("keeps the end while it is later, and moves it along when it is not", () => {
    expect(withFrom({ from: "09:00", to: "12:00" }, "10:00")).toEqual({ from: "10:00", to: "12:00" })
    expect(withFrom({ from: "09:00", to: "10:00" }, "10:00")).toEqual({ from: "10:00", to: "11:00" })
    expect(withFrom({ from: "09:00", to: "10:00" }, "23:00")).toEqual({ from: "23:00", to: "23:30" })
  })
})

describe("lengthLimits", () => {
  it("names the limits the room has", () => {
    expect(lengthLimits({ minMin: 30, maxMin: 120 })).toBe("bookings of 30m to 2h")
    expect(lengthLimits({ minMin: 90, maxMin: null })).toBe("bookings of 1h 30m or more")
    expect(lengthLimits({ minMin: null, maxMin: 120 })).toBe("bookings of up to 2h")
  })
})
