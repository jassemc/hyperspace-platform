import { expect, it, vi } from "vitest"
import { getListResources } from "@/lib/service"
import { loadRoomsToGive } from "./load-rooms"

vi.mock("@/lib/service", () => ({ getListResources: vi.fn() }))

it("lists the rooms by name, seat 2 before seat 10", async () => {
  const results = ["Seat 10", "Seat 2", "Office"].map((name) => ({ id: name, name }))
  vi.mocked(getListResources).mockResolvedValue({ results, total: 3 } as never)
  expect((await loadRoomsToGive()).results.map(({ name }) => name)).toEqual(["Office", "Seat 2", "Seat 10"])
})
