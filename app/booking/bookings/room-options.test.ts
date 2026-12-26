import { describe, expect, it } from "vitest"
import type { ResourceDto } from "@/lib/service/HsService"
import { roomOptions } from "./room-options"

const rooms = [
  { id: "1", name: "Orion", capacity: 8, resourceType: { name: "Meeting room" } },
  { id: "2", name: "Café Lounge", capacity: 1, resourceType: { name: "Event space" } },
  { id: "3", name: "Vega" },
] as unknown as ResourceDto[]

describe("roomOptions", () => {
  it("describes each room by its kind and size", () => {
    expect(roomOptions(rooms, "")).toEqual([
      { id: "1", title: "Orion", detail: "Meeting room, 8 people" },
      { id: "2", title: "Café Lounge", detail: "Event space, 1 person" },
      { id: "3", title: "Vega", detail: "" },
    ])
  })

  it("finds a room by name or kind, whatever the case or accents", () => {
    expect(roomOptions(rooms, " cafe ").map(({ id }) => id)).toEqual(["2"])
    expect(roomOptions(rooms, "MEETING").map(({ id }) => id)).toEqual(["1"])
    expect(roomOptions(rooms, "zzz")).toEqual([])
  })
})
