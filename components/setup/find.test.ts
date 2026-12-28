import { describe, expect, it } from "vitest"
import { matches, splitList } from "./find"

it("finds words in any order, without accents or capitals", () => {
  expect(matches("Café & pâtisserie, 25 TND", "patisserie cafe")).toBe(true)
  expect(matches("Meeting Room", "meeting desk")).toBe(false)
})

it("matches everything while nothing is typed", () => {
  expect(matches("Locker", "  ")).toBe(true)
})

describe("splitList", () => {
  const rows = [
    { in: "b", name: "Office", sold: true },
    { in: "a", name: "Day pass", sold: true },
    { in: "a", name: "Old day pass", sold: false },
    { in: "a", name: "Full time", sold: true },
  ]
  const options = {
    rows,
    typed: "",
    searchText: (row: (typeof rows)[number]) => row.name,
    tabs: [
      { label: "All", test: () => true },
      { label: "On sale", test: (row: (typeof rows)[number]) => row.sold },
      { label: "No longer sold", test: (row: (typeof rows)[number]) => !row.sold },
    ],
    tabLabel: "All",
    groups: [{ id: "a", title: "Coworking" }, { id: "b", title: "Offices" }, { id: "c", title: "Empty" }],
    groupOf: (row: (typeof rows)[number]) => row.in,
    picked: null as string | null,
  }
  const counts = (list: { label?: string; title?: string; count: number }[]) =>
    list.map(({ label, title, count }) => [label ?? title, count])
  const names = (list: { name: string }[]) => list.map(({ name }) => name)

  it("shows everything in the order of the groups", () => {
    const list = splitList(options)
    expect(names(list.shown)).toEqual(["Day pass", "Old day pass", "Full time", "Office"])
    expect(counts(list.tabs)).toEqual([["All", 4], ["On sale", 3], ["No longer sold", 1]])
    expect(counts(list.picks)).toEqual([["Coworking", 3], ["Offices", 1]])
  })

  it("counts the tabs for the search and the group chosen", () => {
    const list = splitList({ ...options, typed: "day", picked: "a", tabLabel: "On sale" })
    expect(names(list.shown)).toEqual(["Day pass"])
    expect(counts(list.tabs)).toEqual([["All", 2], ["On sale", 1], ["No longer sold", 1]])
  })

  it("counts the groups for the search and the tab, and keeps the ones left empty", () => {
    const list = splitList({ ...options, typed: "office", picked: "a", tabLabel: "On sale" })
    expect(names(list.shown)).toEqual([])
    expect(list.found).toBe(1)
    expect(counts(list.picks)).toEqual([["Coworking", 0], ["Offices", 1]])
  })

  it("keeps a group without rows when it has something to say about that", () => {
    const groups = [...options.groups, { id: "d", title: "Hot desk", empty: "No price yet." }]
    const list = splitList({ ...options, groups, picked: "d" })
    expect(list.shown).toEqual([])
    expect(list.pick?.empty).toBe("No price yet.")
    expect(counts(list.picks)).toEqual([["Coworking", 3], ["Offices", 1], ["Hot desk", 0]])
  })

  it("shows every group again once the one chosen is gone", () => {
    const list = splitList({ ...options, picked: "c" })
    expect(list.pick).toBeUndefined()
    expect(list.shown).toHaveLength(4)
  })

  it("works without tabs or groups", () => {
    const list = splitList({ rows, typed: "office", searchText: options.searchText })
    expect(names(list.shown)).toEqual(["Office"])
    expect(list.tabs).toEqual([])
    expect(list.picks).toEqual([])
  })
})
