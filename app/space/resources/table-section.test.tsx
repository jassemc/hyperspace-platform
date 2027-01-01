import { beforeEach, expect, it, vi } from "vitest"
import { getListResources, getResourceCounts } from "@/lib/service"
import { ResourceTableSection } from "./table-section"

const roomTypes = vi.hoisted(() => vi.fn())
vi.mock("@/lib/service", () => ({ getListResources: vi.fn(), getResourceCounts: vi.fn() }))
vi.mock("@/lib/room-types", () => ({ roomTypes }))
vi.mock("@/lib/auth/role", () => ({ isAdmin: async () => true }))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))
vi.mock("./resource-table", () => ({ ResourceTable: () => null }))

beforeEach(() => {
  roomTypes.mockResolvedValue([{ id: "type-1", slug: "office" }])
  vi.mocked(getListResources).mockReset().mockResolvedValue({ results: [{ id: "r1" }], meta: { totalItems: 4 } } as never)
  vi.mocked(getResourceCounts).mockReset().mockResolvedValue({ total: 9, counts: [{ key: "occupied", count: 4 }], byType: [] } as never)
})

it("loads only the page on screen, and the numbers of every tab in one call", async () => {
  const { props } = await ResourceTableSection({ searchParams: { type: "office", status: "occupied", name: "desk", page: "2" } })
  const [query] = vi.mocked(getListResources).mock.calls[0]
  expect(getListResources).toHaveBeenCalledTimes(1)
  expect(query).toMatchObject({ resourceTypeId: "type-1", status: "occupied", q: "desk", sort: "ASC" })
  expect(query.offset).toBe(query.limit)
  expect(getResourceCounts).toHaveBeenCalledExactlyOnceWith({ resourceTypeId: "type-1", q: "desk" })
  expect(props).toMatchObject({ data: [{ id: "r1" }], totalCount: 4, allCount: 9 })
  expect(props.tabs.find(({ value }: { value: string }) => value === "occupied")?.count).toBe(4)
})

it("shows no rooms for a type that does not exist, instead of all of them", async () => {
  const { props } = await ResourceTableSection({ searchParams: { type: "gone" } })
  expect(getListResources).not.toHaveBeenCalled()
  expect(props).toMatchObject({ data: [], totalCount: 0, allCount: 0 })
})

it("does not say there are none when the types could not be loaded", async () => {
  roomTypes.mockResolvedValue(null)
  const { props } = await ResourceTableSection({ searchParams: { type: "office" } })
  expect(getListResources).not.toHaveBeenCalled()
  expect(props.data).toBeNull()
  expect(props.allCount).toBeUndefined()
})
