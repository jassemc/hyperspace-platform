import { expect, it, vi } from "vitest"
import { getListLocations } from "@/lib/service"
import { noLocationYet } from "./locations"

vi.mock("@/lib/service", () => ({ getListLocations: vi.fn() }))
vi.mock("@/lib/cached-stats", () => ({ cachedStats: () => vi.fn() }))

it.each([
  ["there is none", [], true],
  ["there is one", [{ id: "l-1" }], false],
])("knows if a location is still missing when %s", async (_, results, missing) => {
  vi.mocked(getListLocations).mockResolvedValue({ results } as never)
  expect(await noLocationYet()).toBe(missing)
})

it("does not take an outage for a missing location", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.mocked(getListLocations).mockRejectedValue(new Error("down"))
  expect(await noLocationYet()).toBe(false)
})
