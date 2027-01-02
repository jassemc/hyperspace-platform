import { expect, it, vi } from "vitest"

const isAdmin = vi.hoisted(() => vi.fn())
vi.mock("@/lib/auth/role", () => ({ isAdmin }))
vi.mock("@/lib/auth/load-or-null", () => ({ loadOrNull: (_what: string, rows: Promise<unknown>) => rows }))
vi.mock("@/lib/service", () => ({
  getListResourceTypes: async () => ({ results: [{ id: "office" }, { id: "phone" }], meta: { totalItems: 2 } }),
  getResourceCounts: async () => ({
    byType: [{ resourceTypeId: "office", total: 6, counts: [{ key: "available", count: 4 }, { key: "reserved", count: 0 }, { key: "partially_occupied", count: 2 }] }],
  }),
}))
vi.mock("./room-type-list", () => ({ RoomTypeList: () => null }))

import RoomTypesPage from "./page"

it.each([true, false])("says how the rooms of each type stand, from the counts (admin: %s)", async (admin) => {
  isAdmin.mockResolvedValue(admin)
  const { props } = await RoomTypesPage()
  expect(props.canManage).toBe(admin)
  expect(props.rooms).toEqual({ office: { total: 6, note: "4 available, 2 free soon" } })
})
