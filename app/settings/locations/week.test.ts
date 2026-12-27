import { describe, expect, it } from "vitest"
import { addressLine, comingDaysOff, weekLines, weekOf } from "./week"

describe("weekOf", () => {
  it("draws every day over the same hours, breaks included", () => {
    const week = weekOf({ mon: [{ open: "14:00", close: "18:00" }, { open: "08:00", close: "13:00" }], tue: [{ open: "10:00", close: "13:00" }] })!
    expect([week.from, week.to, week.rows.length]).toEqual(["08:00", "18:00", 7])
    expect(week.rows[0]).toMatchObject({ label: "Monday", hours: "08:00 to 13:00, 14:00 to 18:00", bars: [{ left: 0, width: 50 }, { left: 60, width: 40 }] })
    expect(week.rows[1].bars).toEqual([{ left: 20, width: 30 }])
    expect(week.rows[6]).toMatchObject({ hours: "Closed", bars: [] })
  })
  it("is null without any hours", () => {
    expect(weekOf({})).toBeNull()
    expect(weekOf(null)).toBeNull()
  })
})

describe("comingDaysOff", () => {
  const today = "2026-12-27"
  it("puts a yearly day at its next date, and the next day off first", () => {
    const days = [
      { from: "2026-10-15", to: "2026-10-15", description: "Evacuation Day", occurrence: "yearly" as const },
      { from: "2024-01-01", to: "2024-01-01", description: "New Year", occurrence: "yearly" as const },
      { from: "2026-12-01", to: "2026-12-27", description: "Works" },
      { from: "2026-11-01", to: "2026-11-02", description: "Over" },
    ]
    expect(comingDaysOff(days, today).map(({ from, description }) => [from, description])).toEqual([
      ["2026-12-01", "Works"],
      ["2027-01-01", "New Year"],
      ["2027-10-15", "Evacuation Day"],
    ])
  })
  it("knows a yearly break over New Year is still on", () => {
    const holidays = [{ from: "2024-12-24", to: "2025-01-02", description: "Holidays", occurrence: "yearly" as const }]
    expect(comingDaysOff(holidays, "2027-01-01")[0]).toMatchObject({ from: "2026-12-24", to: "2027-01-02" })
    expect(comingDaysOff(holidays, "2027-01-03")[0]).toMatchObject({ from: "2027-12-24", to: "2028-01-02" })
  })
})

it("writes the address on one line", () => {
  expect(addressLine({ street: "1 Rue X", zip: "7000", city: "Bizerte", country: "Tunisia" })).toBe("1 Rue X, 7000 Bizerte, Tunisia")
  expect(addressLine({ street: "1 Rue X", formattedAddress: "The port" })).toBe("The port")
  expect(addressLine(null)).toBe("")
})

describe("weekLines", () => {
  const day = [{ open: "09:00", close: "19:00" }]

  it("puts days that follow each other with the same hours on one line", () => {
    expect(weekLines({ mon: day, tue: day, wed: day, thu: day, fri: day })).toEqual([
      { days: "Monday to Friday", hours: "09:00 to 19:00" },
      { days: "Saturday and Sunday", hours: "Closed" },
    ])
  })

  it("says every day when they are all the same", () => {
    expect(weekLines({ mon: day, tue: day, wed: day, thu: day, fri: day, sat: day, sun: day })).toEqual([
      { days: "Every day", hours: "09:00 to 19:00" },
    ])
    expect(weekLines({})).toEqual([{ days: "Every day", hours: "Closed" }])
  })

  it("does not join the same hours across a different day", () => {
    expect(weekLines({ mon: day, wed: day }).map(({ days }) => days)).toEqual(["Monday", "Tuesday", "Wednesday", "Thursday to Sunday"])
  })
})
