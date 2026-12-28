import { describe, expect, it } from "vitest"
import { childChanges, childChoices, parentChoices, type RoomChoice } from "./room-form-place"

const room = (id: string, more: Partial<RoomChoice> = {}): RoomChoice => ({
  id,
  name: id,
  parentId: null,
  locationId: "tunis",
  resourceTypeId: "t",
  typeName: "Type",
  capacity: 4,
  active: true,
  targetPlanIds: [],
  ...more,
})
const rooms = [
  room("floor"),
  room("office", { parentId: "floor" }),
  room("desk 10", { parentId: "office", capacity: 1 }),
  room("desk 2", { parentId: "office", capacity: 1 }),
  room("loose desk", { capacity: 1 }),
  room("old", { active: false }),
  room("far", { locationId: "sfax" }),
]
const ids = (found: RoomChoice[]) => found.map(({ id }) => id)
const at = { rooms, locationId: "tunis", parentId: null, childIds: [] as string[] }

describe("parentChoices", () => {
  it("offers rooms of the same location that hold more than one person", () => {
    expect(ids(parentChoices(at))).toEqual(["floor", "office"])
  })

  it("leaves out the room itself and whatever is inside it", () => {
    expect(ids(parentChoices({ ...at, roomId: "floor" }))).toEqual([])
  })

  it("leaves out a room picked to go inside, and what that one holds", () => {
    expect(ids(parentChoices({ ...at, childIds: ["floor"] }))).toEqual([])
  })

  it("keeps the one it has, even if that would not be offered", () => {
    expect(ids(parentChoices({ ...at, parentId: "old" }))).toEqual(["floor", "office", "old"])
  })
})

describe("childChoices", () => {
  it("offers what is not picked yet, desk 2 before desk 10", () => {
    expect(ids(childChoices({ ...at, roomId: "office", childIds: ["loose desk"] }))).toEqual(["desk 2", "desk 10", "floor"])
  })

  it("leaves out the room around it, however far", () => {
    expect(ids(childChoices({ ...at, parentId: "office" }))).toEqual(["loose desk"])
  })

  it("offers only rooms that are in no other one", () => {
    expect(ids(childChoices(at))).toEqual(["floor", "loose desk"])
  })
})

describe("childChanges", () => {
  it("names only what was put in and what was taken out", () => {
    expect(childChanges(["a", "b"], ["b", "c"])).toEqual({ added: ["c"], removed: ["a"] })
  })

  it("has none when one is taken out and put back", () => {
    expect(childChanges(["a", "b"], ["b", "a"])).toEqual({ added: [], removed: [] })
  })
})
