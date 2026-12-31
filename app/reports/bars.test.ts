import { describe, expect, it } from "vitest"
import { axisFigure, axisName, axisScale, barHeights, chartRows, leastHeight, figureText, hasBars, isDaily, shares } from "./bar-math"

describe("barHeights", () => {
  it("scales to the largest", () => expect(barHeights([50, 100, 0])).toEqual([50, 100, 0]))
  it("draws nothing when everything is zero", () => expect(barHeights([0, 0])).toEqual([0, 0]))
  it("draws nothing for a figure below zero", () => expect(barHeights([-20, 40])).toEqual([0, 100]))
})

describe("shares", () => {
  it("gives each part as a percentage of the total", () => expect(shares([30, 12, 0], 120)).toEqual([25, 10, 0]))
  it("never divides by zero", () => expect(shares([0, 0, 0], 0)).toEqual([0, 0, 0]))
})

describe("chartRows", () => {
  it("gives Recharts short months and no negative bar", () =>
    expect(
      chartRows([
        { label: "November", parts: [300, -20] },
        { label: "December", parts: [120, 40], unfinished: true },
      ]),
    ).toEqual([
      { index: 0, label: "Nov", unfinished: false, p0: 300, p1: 0 },
      { index: 1, label: "Dec", unfinished: true, p0: 120, p1: 40 },
    ]))
})

describe("chartRows over a chosen period", () => {
  it("keeps a label written for the axis when the month has a long one too", () =>
    expect(chartRows([{ label: "Jan 26", longLabel: "January 2026", parts: [1] }])[0].label).toBe("Jan 26"))
})

describe("axisName", () => {
  const named = (count: number, on: ("always" | "wide")[] = ["always", "wide"]) =>
    Array.from({ length: count }, (_, index) => index).filter((index) => on.some((name) => name === axisName(index, count)))

  it.each([1, 6, 12])("names every one of %d months", (count) => expect(named(count, ["always"])).toHaveLength(count))

  it("names every third of more months, counted back from the last", () => {
    expect(named(13)).toEqual([0, 3, 6, 9, 12])
    expect(named(14)).toEqual([1, 4, 7, 10, 13])
    expect(named(36)).toEqual([2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35])
  })

  it("leaves every other name out on a phone when there are more than eight, never the last", () => {
    expect(named(24, ["always"])).toHaveLength(8)
    expect(named(36, ["always"])).toEqual([5, 11, 17, 23, 29, 35])
  })
})

describe("leastHeight", () => {
  it("keeps a tiny figure visible, and draws nothing for zero, below zero or a missing row", () => {
    const rows = chartRows([{ label: "November", parts: [9000, 0.5] }, { label: "December", parts: [9000, 0] }, { label: "January", parts: [9000, -4] }])
    expect([0, 1, 2, 3].map((index) => leastHeight(rows[index], "p1"))).toEqual([2, 0, 0, 0])
  })
})

describe("isDaily", () => {
  it("knows days by their number, and months by their name", () => {
    expect(isDaily([{ label: "1" }, { label: "31" }])).toBe(true)
    expect(isDaily([{ label: "Jan 26" }])).toBe(false)
    expect(isDaily([])).toBe(false)
  })
})

describe("axisScale", () => {
  it("ends on a round number above the largest", () => {
    expect(axisScale([0, 3179.3])).toEqual({ ticks: [0, 1000, 2000, 3000, 4000], domain: [0, 4000] })
    expect(axisScale([0, 1930])).toEqual({ ticks: [0, 500, 1000, 1500, 2000], domain: [0, 2000] })
  })

  it("leaves only the room needed below zero", () => {
    const { ticks, domain } = axisScale([-40, 3139])
    expect(ticks).toEqual([0, 1000, 2000, 3000, 4000])
    expect(domain).toEqual([expect.closeTo(-46), 4000])
    expect(axisScale([-2600, 3000]).ticks).toEqual([-2000, 0, 2000, 4000])
  })

  it("counts in whole numbers, and has a scale for nothing at all", () => {
    expect(axisScale([0, 1], true).ticks).toEqual([0, 1])
    expect(axisScale([0, 6], true).ticks).toEqual([0, 2, 4, 6])
    expect(axisScale([], true)).toEqual({ ticks: [0], domain: [0, 0] })
  })
})

describe("axisFigure", () => {
  it.each([[0, 2000, "0"], [1500, 2000, "1,500"], [-500, 2000, "-500"], [5000, 15000, "5K"], [12500, 15000, "12.5K"]])(
    "writes %d on an axis up to %d as %s",
    (value, largest, text) => expect(axisFigure(value, largest)).toBe(text),
  )
})

describe("hasBars", () => {
  it("draws no chart for an empty period", () => {
    expect(hasBars([{ parts: [0, 0] }, { parts: [0] }])).toBe(false)
    expect(hasBars([{ parts: [0, 5] }])).toBe(true)
  })

  it("draws no chart when nothing is above zero", () => {
    expect(hasBars([{ parts: [-5, 0] }])).toBe(false)
    expect(hasBars([])).toBe(false)
  })
})

describe("figureText", () => {
  it("writes money with its currency", () => expect(figureText(1310.5, "money")).toBe("1,310.5 TND"))
  it.each([
    [0, "0"],
    [12, "12"],
    [1200, "1,200"],
  ])("writes a count of %d as a plain whole number", (count, text) => expect(figureText(count, "count")).toBe(text))
})
