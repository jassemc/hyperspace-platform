import { describe, expect, it } from "vitest"
import { statusTabs } from "./resource-status"

describe("statusTabs", () => {
  it("counts the rooms in each status, and says 0 where there are none", () => {
    const tabs = statusTabs([{ status: "available" }, { status: "occupied" }, { status: "available" }])
    expect(tabs.map(({ label, count }) => [label, count])).toEqual([
      ["Available", 2],
      ["Reserved", 0],
      ["Free soon", 0],
      ["Occupied", 1],
      ["Unavailable", 0],
    ])
  })

  it("has no numbers when the rooms could not be counted", () => {
    expect(statusTabs(null).map(({ count }) => count)).toEqual(Array(5).fill(undefined))
  })
})
