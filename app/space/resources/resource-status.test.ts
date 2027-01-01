import { describe, expect, it } from "vitest"
import { statusTabs, statusLook } from "./resource-status"

describe("statusTabs", () => {
  it("names every status in the order of the page, with its number", () => {
    const tabs = statusTabs({ counts: [{ key: "occupied", count: 1 }, { key: "available", count: 2 }, { key: "reserved", count: 0 }] })
    expect(tabs.map(({ label, count }) => [label, count])).toEqual([
      ["Available", 2],
      ["Reserved", 0],
      ["Free soon", undefined],
      ["Occupied", 1],
      ["Unavailable", undefined],
    ])
  })

  it("has no numbers when the rooms could not be counted", () => {
    expect(statusTabs(null).map(({ count }) => count)).toEqual(Array(5).fill(undefined))
  })
})

describe("statusLook", () => {
  it("says an archived room is archived, whatever its status", () => {
    expect(statusLook({ active: false, status: "available" }).text).toBe("Archived")
    expect(statusLook({ active: true, status: "partially_occupied" }).text).toBe("Free soon")
  })
})
