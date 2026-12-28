import { describe, expect, it } from "vitest"
import { groupCounts, matches } from "./find"

it("finds words in any order, without accents or capitals", () => {
  expect(matches("Café & pâtisserie, 25 TND", "patisserie cafe")).toBe(true)
  expect(matches("Meeting Room", "meeting desk")).toBe(false)
})

it("matches everything while nothing is typed", () => {
  expect(matches("Locker", "  ")).toBe(true)
})

describe("groupCounts", () => {
  const groups = [{ id: "a", title: "Coworking" }, { id: "b", title: "Offices" }, { id: "c", title: "Empty" }]
  const rows = [{ in: "a", name: "Day pass" }, { in: "a", name: "Full time" }, { in: "b", name: "Office" }]
  const count = (found: (row: (typeof rows)[number]) => boolean) =>
    groupCounts(groups, rows, (row) => row.in, found).map(({ title, count: number }) => [title, number])

  it("counts the rows of each group that has any", () => {
    expect(count(() => true)).toEqual([["Coworking", 2], ["Offices", 1]])
  })

  it("keeps a group that the search leaves empty, so that nothing jumps while typing", () => {
    expect(count(({ name }) => name === "Office")).toEqual([["Coworking", 0], ["Offices", 1]])
  })
})
