import { describe, expect, it } from "vitest"
import { barHeights, chartRows, leastHeight, figureText, hasBars, shares, tickEvery } from "./bar-math"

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

describe("tickEvery", () => {
  it.each([
    [1, 1],
    [6, 1],
    [12, 1],
    [13, 3],
    [36, 3],
  ])("for %d months names one in %d", (count, every) => expect(tickEvery(count)).toBe(every))
})

describe("leastHeight", () => {
  it("keeps a tiny figure visible, and draws nothing for zero, below zero or a missing row", () => {
    const rows = chartRows([{ label: "November", parts: [9000, 0.5] }, { label: "December", parts: [9000, 0] }, { label: "January", parts: [9000, -4] }])
    expect([0, 1, 2, 3].map((index) => leastHeight(rows[index], "p1"))).toEqual([2, 0, 0, 0])
  })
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
