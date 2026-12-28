import { describe, expect, it } from "vitest"
import { dayHours, hoursText } from "./day-hours"

const bucket = (hour: string, concurrent: number) => ({ bucket: `2026-12-28T${hour}:00:00.000Z`, concurrent })
/** Tunis is an hour ahead, so 08:00 UTC is 09:00 there. */
const day = { date: "2026-12-28", timeZone: "Africa/Tunis", windows: [{ open: "09:00", close: "12:00" }] }
const now = Date.parse("2026-12-28T09:30:00Z")
const quiet = ["06", "07", "08", "09", "10", "11", "12"].map((hour) => bucket(hour, 0))
const withPeople = (people: Record<string, number>) =>
  quiet.map((one) => ({ ...one, concurrent: people[one.bucket.slice(11, 13)] ?? 0 }))

describe("dayHours", () => {
  it("shows the opening hours, with what is still to come apart", () => {
    expect(dayHours(withPeople({ "08": 2, "09": 5 }), day, now).map(({ from, people, when }) => [from, people, when])).toEqual([
      ["09:00", 2, "over"],
      ["10:00", 5, "now"],
      ["11:00", 0, "later"],
    ])
  })

  it("goes on for people who are there outside the opening hours", () => {
    const evening = Date.parse("2026-12-28T12:30:00Z")
    expect(dayHours(withPeople({ "07": 1, "12": 1 }), day, evening).map(({ from }) => from)).toEqual(["08:00", "09:00", "10:00", "11:00", "12:00", "13:00"])
  })

  it("has nothing to show before the first person comes, or on a day off", () => {
    expect(dayHours(quiet, day, now)).toEqual([])
  })

  it("shows the hours with people on a day without opening hours", () => {
    expect(dayHours(withPeople({ "08": 1 }), { ...day, windows: [] }, now).map(({ from }) => from)).toEqual(["09:00"])
  })
})

describe("hoursText", () => {
  it("names the busiest hour, the first of equals", () => {
    expect(hoursText(dayHours(withPeople({ "08": 5, "09": 5 }), day, now))).toBe("Most people at once: 5, from 09:00 to 10:00.")
  })
})
