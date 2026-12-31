import { describe, expect, it } from "vitest"
import {
  activeChoice,
  comparedWith,
  fitMonths,
  MAX_MONTHS,
  monthBeside,
  monthLabel,
  periodBefore,
  periodInWords,
  quickChoice,
  readPeriod,
  readTab,
  REPORT_TABS,
  reportHref,
  shortMonthLabel,
  TAB_LABELS,
} from "./report-period"

const today = "2026-12-31"

describe("readTab", () => {
  it("opens Overview unless the link names a tab", () => {
    expect(readTab(undefined)).toBe("overview")
    expect(readTab("nope")).toBe("overview")
    expect(readTab("running-costs")).toBe("running-costs")
    expect(readTab(["money", "x"])).toBe("money")
  })

  it("has a name for every tab", () => {
    expect(REPORT_TABS.map((tab) => TAB_LABELS[tab])).toEqual([
      "Overview", "Money", "Running costs", "People", "Opportunities", "Space",
    ])
  })
})

describe("readPeriod", () => {
  const thisYear = readPeriod(undefined, undefined, today)

  it("covers this year when the link says nothing", () => {
    expect(thisYear).toMatchObject({
      fromMonth: "2026-01",
      toMonth: "2026-12",
      range: { from: "2026-01-01", to: "2026-12-31" },
      current: "2026-12",
      holdsCurrent: true,
    })
    expect(thisYear.months).toHaveLength(12)
    expect(thisYear.months[0]).toBe("2026-01")
    expect(thisYear.months[11]).toBe("2026-12")
  })

  it("stops at today in the running month", () => {
    expect(readPeriod("2026-10", "2026-12", "2026-12-10").range.to).toBe("2026-12-10")
  })

  it("ends a finished month on its last day", () => {
    const february = readPeriod("2026-02", "2026-02", today)
    expect(february.range).toEqual({ from: "2026-02-01", to: "2026-02-28" })
    expect(february.months).toEqual(["2026-02"])
    expect(february.holdsCurrent).toBe(false)
    expect(readPeriod("2024-02", "2024-02", today).range.to).toBe("2024-02-29")
  })

  it("reads the first of a value given twice", () => {
    expect(readPeriod(["2026-02", "2026-05"], ["2026-03"], today)).toEqual(readPeriod("2026-02", "2026-03", today))
  })

  it.each([
    ["a month that does not exist", "2026-13", "2026-12"],
    ["the end before the start", "2026-06", "2026-03"],
    ["a month to come", "2026-01", "2027-01"],
    ["38 months", "2023-11", "2026-12"],
    ["37 months", "2023-12", "2026-12"],
    ["a year written with zeros", "0026-01", "0026-03"],
    ["no month at all", "abc", undefined],
    ["a start alone", "2026-03", undefined],
    ["an end alone", undefined, "2026-03"],
  ])("falls back to this year for %s", (_, from, to) => {
    expect(readPeriod(from, to, today)).toEqual(thisYear)
  })

  it("accepts the longest period", () => {
    const longest = readPeriod("2024-01", "2026-12", today)
    expect(longest.fromMonth).toBe("2024-01")
    expect(longest.months).toHaveLength(MAX_MONTHS)
  })
})

describe("quick choices", () => {
  it("names the months of each", () => {
    expect(quickChoice("this-month", today)).toEqual({ from: "2026-12", to: "2026-12" })
    expect(quickChoice("last-month", today)).toEqual({ from: "2026-11", to: "2026-11" })
    expect(quickChoice("last-month", "2027-01-31")).toEqual({ from: "2026-12", to: "2026-12" })
    expect(quickChoice("this-year", "2027-03-05")).toEqual({ from: "2027-01", to: "2027-03" })
    expect(quickChoice("last-year", today)).toEqual({ from: "2025-01", to: "2025-12" })
    expect(quickChoice("last-6", today)).toEqual({ from: "2026-07", to: "2026-12" })
    expect(quickChoice("last-12", today)).toEqual({ from: "2026-01", to: "2026-12" })
    expect(quickChoice("last-12", "2027-03-05")).toEqual({ from: "2026-04", to: "2027-03" })
  })

  it("marks the first that matches the period", () => {
    const active = (from: string, to: string, day = today) => activeChoice(readPeriod(from, to, day), day)
    expect(active("2026-12", "2026-12")).toBe("this-month")
    expect(active("2026-11", "2026-11")).toBe("last-month")
    expect(active("2027-01", "2027-01", "2027-01-05")).toBe("this-month")
    expect(active("2026-01", "2026-12")).toBe("this-year")
    expect(active("2025-01", "2025-12")).toBe("last-year")
    expect(active("2026-07", "2026-12")).toBe("last-6")
    expect(active("2026-04", "2027-03", "2027-03-05")).toBe("last-12")
    expect(active("2026-02", "2026-12")).toBeNull()
  })
})

describe("the steps of a period", () => {
  it("are the days of a single month, up to today while it is running", () => {
    const last = readPeriod("2026-11", "2026-11", today)
    expect(last.daily).toBe(true)
    expect(last.steps).toHaveLength(30)
    expect([last.steps[0], last.steps.at(-1)]).toEqual(["2026-11-01", "2026-11-30"])
    expect(readPeriod("2026-12", "2026-12", "2026-12-03").steps).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"])
  })

  it("are the months of a longer one", () => {
    const two = readPeriod("2026-11", "2026-12", today)
    expect(two.daily).toBe(false)
    expect(two.steps).toEqual(["2026-11", "2026-12"])
  })
})

describe("monthBeside", () => {
  it("goes one month back or on, and never past the running one", () => {
    const beside = (month: string, count: 1 | -1) => monthBeside({ toMonth: month, current: "2026-12" }, count)
    expect(beside("2026-01", -1)).toBe("2025-12")
    expect(beside("2026-11", 1)).toBe("2026-12")
    expect(beside("2026-12", 1)).toBeNull()
  })
})

describe("periodInWords", () => {
  const words = (from: string, to: string, day = today) => periodInWords(readPeriod(from, to, day))

  it("names the year once when there is one", () => {
    expect(words("2026-01", "2026-12", "2027-02-01")).toBe("January to December 2026")
    expect(words("2026-03", "2026-03")).toBe("March 2026")
    expect(words("2025-11", "2026-02")).toBe("November 2025 to February 2026")
  })

  it("says the running month is not over", () => {
    expect(words("2026-01", "2026-12")).toBe("January to December 2026, December so far")
    expect(words("2026-12", "2026-12")).toBe("December 2026, so far")
    expect(words("2026-11", "2027-01", "2027-01-05")).toBe("November 2026 to January 2027, January so far")
  })
})

describe("periodBefore", () => {
  const before = (from: string, to: string, day = today) => periodBefore(readPeriod(from, to, day))

  it("is the month before for a single month", () => {
    expect(before("2026-11", "2026-11")).toMatchObject({ fromMonth: "2026-10", range: { from: "2026-10-01", to: "2026-10-31" }, daily: true })
    expect(before("2026-01", "2026-01").range).toEqual({ from: "2025-12-01", to: "2025-12-31" })
  })

  it("is the same months a year before for a longer one", () => {
    expect(before("2026-07", "2026-11")).toMatchObject({
      range: { from: "2025-07-01", to: "2025-11-30" },
      months: ["2025-07", "2025-08", "2025-09", "2025-10", "2025-11"],
      holdsCurrent: false,
    })
  })

  it("stops on the same day while the last month is still running", () => {
    expect(before("2026-12", "2026-12", "2026-12-10").range).toEqual({ from: "2026-11-01", to: "2026-11-10" })
    expect(before("2026-07", "2026-12", "2026-12-10").range).toEqual({ from: "2025-07-01", to: "2025-12-10" })
  })

  it("stops on the last day of a shorter month", () => {
    expect(before("2026-12", "2026-12", "2026-12-31").range.to).toBe("2026-11-30")
    expect(before("2026-03", "2026-03", "2026-03-30").range.to).toBe("2026-02-28")
  })

  it("is said in words, with its last day when the month was not whole", () => {
    expect(comparedWith(before("2026-11", "2026-11"))).toBe("October 2026")
    expect(comparedWith(before("2026-12", "2026-12", "2026-12-10"))).toBe("November 2026, up to 10 November")
  })
})

describe("month labels", () => {
  it("says of the running month only that it is not over", () => {
    const label = monthLabel(readPeriod(undefined, undefined, today))
    expect(label("2026-12")).toBe("December 2026, so far")
    expect(label("2026-11")).toBe("November 2026")
  })

  it("adds the year to a short name only when there are two", () => {
    expect(shortMonthLabel(readPeriod("2026-01", "2026-12", today))("2026-01")).toBe("Jan")
    expect(shortMonthLabel(readPeriod("2025-11", "2026-02", today))("2026-01")).toBe("Jan 26")
  })

  it("writes every short name in three letters, September too", () => {
    expect(shortMonthLabel(readPeriod("2026-01", "2026-12", today))("2026-09")).toBe("Sep")
    expect(shortMonthLabel(readPeriod("2025-09", "2026-02", today))("2025-09")).toBe("Sep 25")
  })

  it("names a day by its number on the axis, and in full elsewhere", () => {
    const month = readPeriod("2026-11", "2026-11", today)
    expect(shortMonthLabel(month)("2026-11-05")).toBe("5")
    expect(monthLabel(month)("2026-11-05")).toBe("5 November 2026")
  })
})

describe("fitMonths", () => {
  it("leaves months that can be shown as they are", () => {
    expect(fitMonths({ from: "2026-02", to: "2026-05" }, "from")).toEqual({ from: "2026-02", to: "2026-05" })
    expect(fitMonths({ from: "2024-01", to: "2026-12" }, "to")).toEqual({ from: "2024-01", to: "2026-12" })
  })

  it("moves the other end when the start would come after the end", () => {
    expect(fitMonths({ from: "2026-08", to: "2026-05" }, "from")).toEqual({ from: "2026-08", to: "2026-08" })
    expect(fitMonths({ from: "2026-08", to: "2026-05" }, "to")).toEqual({ from: "2026-05", to: "2026-05" })
  })

  it("moves the other end when the months would be more than the longest period", () => {
    expect(fitMonths({ from: "2023-01", to: "2026-12" }, "from")).toEqual({ from: "2023-01", to: "2025-12" })
    expect(fitMonths({ from: "2023-01", to: "2026-12" }, "to")).toEqual({ from: "2024-01", to: "2026-12" })
  })
})

it("keeps the tab and the period in the link", () => {
  expect(reportHref("money", { fromMonth: "2026-01", toMonth: "2026-12" })).toBe(
    "/reports?tab=money&from=2026-01&to=2026-12",
  )
})
