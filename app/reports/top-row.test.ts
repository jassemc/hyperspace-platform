import { describe, expect, it } from "vitest"
import { monthSoFar, topRow } from "./top-row"

const FIGURES = {
  received: 8420,
  receivedBefore: 7900,
  spent: 1310,
  spentBefore: 1180,
  beforeLabel: "by 28 November",
  recurringNowHt: 6150,
  active: 27,
  net: 3,
  peakShare: 0.71,
  won: 6,
  arrived: 19,
}
const PERIOD = { fromMonth: "2026-01", toMonth: "2026-12" }
const tile = (label: string, changes: Partial<Parameters<typeof topRow>[0]>) =>
  topRow({ ...FIGURES, ...changes }, PERIOD).find((figure) => figure.label === label)

describe("monthSoFar", () => {
  const movement = [
    { month: "2026-11", started: 9, ended: 1, activeAtEnd: 24 },
    { month: "2026-12", started: 2, ended: 5, activeAtEnd: 21 },
  ]
  const opportunities = {
    months: [
      { month: "2026-11", arrived: 30, won: 12, lost: 1, open: 17 },
      { month: "2026-12", arrived: 19, won: 6, lost: 3, open: 10 },
    ],
  }

  it("takes the month still running, the last one, from the six-month answers", () => {
    expect(
      monthSoFar({
        income: { recurringNowHt: 6150 },
        movement,
        opportunities,
        openSpace: { seats: 9, peakShareThisMonth: 0.71 },
      }),
    ).toEqual({ recurringNowHt: 6150, active: 21, net: -3, peakShare: 0.71, noSeats: false, won: 6, arrived: 19 })
  })

  it("is null for what could not be loaded, which is not a space without desks", () => {
    expect(monthSoFar({ income: null, movement: null, opportunities: null, openSpace: null })).toEqual({
      recurringNowHt: null, active: null, net: null, peakShare: null, noSeats: false, won: null, arrived: null,
    })
  })

  it("knows a space without hot desks", () => {
    const openSpace = { seats: 0, peakShareThisMonth: null }
    expect(monthSoFar({ income: null, movement, opportunities, openSpace })).toMatchObject({ peakShare: null, noSeats: true })
  })
})

describe("topRow", () => {
  it("writes the six figures", () => {
    expect(topRow(FIGURES, PERIOD)).toEqual([
      { label: "Received", value: "8,420 TND TTC", note: "7,900 TND by 28 November", href: "/reports?tab=money&from=2026-01&to=2026-12" },
      { label: "Spent", value: "1,310 TND", note: "1,180 TND by 28 November", href: "/reports?tab=running-costs&from=2026-01&to=2026-12" },
      { label: "Recurring income", value: "6,150 TND HT", note: "a month", href: "/reports?tab=money&from=2026-01&to=2026-12" },
      { label: "Memberships", value: "27 active", note: "+3 this month", href: "/reports?tab=people&from=2026-01&to=2026-12" },
      { label: "Open space", value: "71% full", note: "at the busiest this month", href: "/reports?tab=space&from=2026-01&to=2026-12" },
      { label: "Opportunities", value: "6 won of 19", note: "arrived this month", href: "/reports?tab=opportunities&from=2026-01&to=2026-12" },
    ])
  })

  it("shows a dash for a figure that could not be loaded, and keeps the others", () => {
    const row = topRow({ ...FIGURES, received: null }, PERIOD)

    expect(row[0]).toEqual({ label: "Received", value: "–", note: "could not be loaded", href: "/reports?tab=money&from=2026-01&to=2026-12" })
    expect(row.slice(1)).toEqual(topRow(FIGURES, PERIOD).slice(1))
  })

  it("shows six dashes when nothing could be loaded", () => {
    const nothing = {
      received: null,
      receivedBefore: null,
      spent: null,
      spentBefore: null,
      beforeLabel: "by 28 November",
      recurringNowHt: null,
      active: null,
      net: null,
      peakShare: null,
      won: null,
      arrived: null,
    }

    expect(topRow(nothing, PERIOD).map(({ value, note }) => [value, note])).toEqual(
      Array.from({ length: 6 }, () => ["–", "could not be loaded"]),
    )
  })

  it("keeps a figure whose month before could not be loaded", () => {
    expect(tile("Spent", { spentBefore: null })).toMatchObject({
      value: "1,310 TND",
      note: "last month could not be loaded",
    })
  })

  it("does not take zero for a failure", () => {
    expect(tile("Received", { received: 0, receivedBefore: 0 })).toMatchObject({
      value: "0 TND TTC",
      note: "0 TND by 28 November",
    })
    expect(tile("Opportunities", { won: 0, arrived: 0 })?.value).toBe("0 won of 0")
  })

  it.each([
    [3, "+3 this month"],
    [0, "0 this month"],
    [-2, "-2 this month"],
  ])("signs a net of %d", (net, note) => expect(tile("Memberships", { net })?.note).toBe(note))

  it("never writes more than full", () => {
    expect(tile("Open space", { peakShare: 1.2 })?.value).toBe("100% full")
  })

  it("says when there are no desks to fill, which is not a failure", () => {
    expect(tile("Open space", { peakShare: null, noSeats: true })).toMatchObject({ value: "–", note: "no hot desks yet" })
  })
})
