import { describe, expect, it } from "vitest"
import { isRoomOpen, toggleRoom, type OpenRooms } from "./open-rooms"

const none: OpenRooms = { others: [], address: null }

describe("toggleRoom", () => {
  it("opens a room and names it in the address", () => {
    expect(toggleRoom(none, "a")).toEqual({ others: [], address: "a" })
  })

  it("keeps the room that was open, so that two can be compared and nothing jumps", () => {
    const both = toggleRoom({ others: [], address: "a" }, "b")
    expect(both).toEqual({ others: ["a"], address: "b" })
    expect([isRoomOpen(both, "a"), isRoomOpen(both, "b"), isRoomOpen(both, "c")]).toEqual([true, true, false])
  })

  it("closes only the room clicked", () => {
    expect(toggleRoom({ others: ["a"], address: "b" }, "a")).toEqual({ others: [], address: "b" })
    expect(toggleRoom({ others: ["a"], address: "b" }, "b")).toEqual({ others: ["a"], address: null })
  })

  it("closes a room that is open twice over, after coming back to it", () => {
    expect(toggleRoom({ others: ["a"], address: "a" }, "a")).toEqual({ others: [], address: null })
  })
})
