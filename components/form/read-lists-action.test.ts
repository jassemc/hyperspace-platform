import { expect, it, vi } from "vitest"
import { getListExtras, getListResources } from "@/lib/service"
import { readListsAction } from "./read-lists-action"

vi.mock("@/lib/service", () => ({ getListExtras: vi.fn(), getListResources: vi.fn() }))
vi.mock("@/lib/locations", () => ({ allLocations: vi.fn() }))

it("lists the rooms to give by name, seat 2 before seat 10", async () => {
  const results = ["Seat 10", "Seat 2", "Office"].map((name) => ({ id: name, name }))
  vi.mocked(getListResources).mockResolvedValue({ results, total: 3 } as never)

  const [rooms] = await readListsAction([{ name: "roomsToGive", args: [] }])
  expect((rooms as { name: string }[]).map(({ name }) => name)).toEqual(["Office", "Seat 2", "Seat 10"])
  expect(getListResources).toHaveBeenCalledWith(expect.objectContaining({ canAssign: true }))
})

it("answers null for a list that failed, and still gives the others", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.mocked(getListExtras).mockRejectedValue(new Error("down"))
  vi.mocked(getListResources).mockResolvedValue({ results: [{ id: "room" }], total: 1 } as never)

  expect(await readListsAction([{ name: "extras", args: [] }, { name: "rooms", args: [] }])).toEqual([null, [{ id: "room" }]])
})

it("reads nothing for a name that is not in the list of reads", async () => {
  expect(await readListsAction([{ name: "deleteRoom", args: [] }, { name: "toString", args: [] }])).toEqual([null, null])
})
