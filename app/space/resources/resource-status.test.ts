import { describe, expect, it } from "vitest"
import { statusTabs, roomsOnPage, statusLook } from "./resource-status"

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

describe("roomsOnPage", () => {
  const rooms = (["available", "occupied", "available", "available"] as const).map((status, at) => ({ id: String(at), status }))

  it("takes the page out of the rooms with the status, and counts all of those", () => {
    const page = roomsOnPage(rooms, { status: "available", limit: 2, offset: 0 })
    expect(page).toEqual({ results: [rooms[0], rooms[2]], total: 3 })
    expect(roomsOnPage(rooms, { status: "available", limit: 2, offset: 2 }).results).toEqual([rooms[3]])
    expect(roomsOnPage(rooms, { limit: 10, offset: 0 })).toEqual({ results: rooms, total: 4 })
  })

  it("does not make rooms that could not be loaded look like none", () => {
    expect(roomsOnPage(null, { limit: 10, offset: 0 })).toEqual({ results: null, total: 0 })
  })
})

describe("statusLook", () => {
  it("says an archived room is archived, whatever its status", () => {
    expect(statusLook({ active: false, status: "available" }).text).toBe("Archived")
    expect(statusLook({ active: true, status: "partially_occupied" }).text).toBe("Free soon")
  })
})
