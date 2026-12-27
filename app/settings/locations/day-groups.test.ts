import { describe, expect, it } from "vitest"
import { closeAt, daysText, fromGroups, joinGroup, moveBreak, openAt, pickDays, removeBreak, splitForBreak, toGroups, toggleDay } from "./day-groups"

const usual = [{ open: "09:00", close: "19:00" }]
const short = [{ open: "09:00", close: "13:00" }]

describe("toGroups", () => {
  it("puts days with the same hours together and leaves closed days out", () => {
    expect(toGroups({ mon: usual, tue: usual, wed: short, thu: usual, sun: [] })).toEqual([
      { days: ["mon", "tue", "thu"], windows: usual },
      { days: ["wed"], windows: short },
    ])
  })

  it("starts with hours to give to days when nothing is open", () => {
    expect(toGroups({})).toEqual([{ days: [], windows: [{ open: "09:00", close: "18:00" }] }])
  })

  it("puts a day whose times were saved out of order in order", () => {
    const [morning, evening] = [{ open: "09:00", close: "12:00" }, { open: "14:00", close: "18:00" }]
    expect(toGroups({ mon: [evening, morning] })).toEqual([{ days: ["mon"], windows: [morning, evening] }])
  })

  it("comes back as the same week", () => {
    const week = { mon: usual, wed: short, sun: usual }
    expect(fromGroups(toGroups(week))).toEqual(week)
  })
})

describe("toggleDay", () => {
  const groups = [{ days: ["mon", "tue"] as const, windows: usual }, { days: [] as const, windows: short }].map((group) => ({ ...group, days: [...group.days] }))

  it("closes a day that the group has, and opens one it does not have, in week order", () => {
    expect(toggleDay(groups, 0, "mon")[0].days).toEqual(["tue"])
    expect(toggleDay(toggleDay(groups, 0, "sun"), 0, "wed")[0].days).toEqual(["mon", "tue", "wed", "sun"])
  })

  it("moves a day over from another group", () => {
    expect(toggleDay(groups, 1, "tue").map(({ days }) => days)).toEqual([["mon"], ["tue"]])
  })
})

it("joinGroup gives the days the hours of the first group", () => {
  const groups = toGroups({ mon: usual, tue: short, wed: usual })
  expect(joinGroup(groups, 1)).toEqual([{ days: ["mon", "tue", "wed"], windows: usual }])
})

describe("daysText", () => {
  it.each([
    [["mon", "tue", "wed", "thu", "fri", "sat", "sun"], "Every day"],
    [["mon", "tue", "wed", "thu", "fri"], "Monday to Friday"],
    [["sat", "sun"], "Saturday and Sunday"],
    [["mon", "tue", "wed", "fri"], "Monday to Wednesday and Friday"],
    [["mon", "wed", "fri"], "Monday, Wednesday and Friday"],
    [["sun"], "Sunday"],
    [[], ""],
  ] as const)("%j", (days, text) => {
    expect(daysText([...days])).toBe(text)
  })
})

describe("splitForBreak", () => {
  it("closes for lunch when the day covers it", () => {
    expect(splitForBreak({ open: "09:00", close: "20:00" })).toEqual([{ open: "09:00", close: "12:00" }, { open: "13:00", close: "20:00" }])
  })

  it("closes for an hour in the middle of any other day", () => {
    expect(splitForBreak({ open: "14:00", close: "20:00" })).toEqual([{ open: "14:00", close: "16:30" }, { open: "17:30", close: "20:00" }])
  })

  it("has no break to offer in a short or unfinished day", () => {
    expect(splitForBreak({ open: "09:00", close: "10:30" })).toBeNull()
    expect(splitForBreak({ open: "09:00", close: "" })).toBeNull()
  })
})

describe("pickDays", () => {
  it("opens the first group on these days, but leaves days with other hours alone", () => {
    const groups = [{ days: ["sun" as const], windows: usual }, { days: ["fri" as const], windows: short }]
    expect(pickDays(groups, ["mon", "tue", "fri"]).map(({ days }) => days)).toEqual([["mon", "tue"], ["fri"]])
  })
})

describe("a day with a break", () => {
  const day = [{ open: "09:00", close: "12:00" }, { open: "13:00", close: "19:00" }]

  it("opens and closes at other times around its break", () => {
    expect(openAt(day, "08:00")).toEqual([{ open: "08:00", close: "12:00" }, day[1]])
    expect(closeAt(day, "20:00")).toEqual([day[0], { open: "13:00", close: "20:00" }])
  })

  it("loses the break when it opens after it or closes before it", () => {
    expect(openAt(day, "12:30")).toEqual([{ open: "12:30", close: "19:00" }])
    expect(openAt(day, "12:00")).toEqual([{ open: "12:00", close: "19:00" }])
    expect(closeAt(day, "13:00")).toEqual([{ open: "09:00", close: "13:00" }])
    expect(closeAt(day, "11:00")).toEqual([{ open: "09:00", close: "11:00" }])
  })

  it("moves and removes the break", () => {
    expect(moveBreak(day, 0, { from: "12:30" })).toEqual([{ open: "09:00", close: "12:30" }, day[1]])
    expect(moveBreak(day, 0, { to: "14:00" })).toEqual([day[0], { open: "14:00", close: "19:00" }])
    expect(removeBreak(day, 0)).toEqual([{ open: "09:00", close: "19:00" }])
  })
})

it("stays open for an hour when it opens after it used to close", () => {
  expect(openAt(usual, "20:00")).toEqual([{ open: "20:00", close: "21:00" }])
  expect(openAt(usual, "23:30")).toEqual([{ open: "23:30", close: "23:59" }])
})
