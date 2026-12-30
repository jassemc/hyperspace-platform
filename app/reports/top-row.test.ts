import { describe, expect, it } from "vitest"
import { topRow } from "./top-row"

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
const tile = (label: string, changes: Partial<Parameters<typeof topRow>[0]>) =>
  topRow({ ...FIGURES, ...changes }).find((figure) => figure.label === label)

describe("topRow", () => {
  it("writes the six figures", () => {
    expect(topRow(FIGURES)).toEqual([
      { label: "Received", value: "8,420 TND TTC", note: "7,900 TND by 28 November", href: "#money" },
      { label: "Spent", value: "1,310 TND", note: "1,180 TND by 28 November", href: "#running-costs" },
      { label: "Recurring income", value: "6,150 TND HT", note: "a month", href: "#money" },
      { label: "Memberships", value: "27 active", note: "+3 this month", href: "#people" },
      { label: "Open space", value: "71% full", note: "at the busiest this month", href: "#space" },
      { label: "Opportunities", value: "6 won of 19", note: "arrived this month", href: "#opportunities" },
    ])
  })

  it("shows a dash for a figure that could not be loaded, and keeps the others", () => {
    const row = topRow({ ...FIGURES, received: null })

    expect(row[0]).toEqual({ label: "Received", value: "–", note: "could not be loaded", href: "#money" })
    expect(row.slice(1)).toEqual(topRow(FIGURES).slice(1))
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

    expect(topRow(nothing).map(({ value, note }) => [value, note])).toEqual(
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
    [-2, "−2 this month"],
  ])("signs a net of %d", (net, note) => expect(tile("Memberships", { net })?.note).toBe(note))

  it("never writes more than full", () => {
    expect(tile("Open space", { peakShare: 1.2 })?.value).toBe("100% full")
  })

  it("says when there are no desks to fill, which is not a failure", () => {
    expect(tile("Open space", { peakShare: null, noSeats: true })).toMatchObject({ value: "–", note: "no hot desks yet" })
  })
})
