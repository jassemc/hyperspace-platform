import { expect, it, vi } from "vitest"

const isAdmin = vi.hoisted(() => vi.fn())
vi.mock("@/lib/auth/role", () => ({ isAdmin }))
vi.mock("@/lib/auth/load-or-null", () => ({ loadOrNull: (_what: string, rows: Promise<unknown>) => rows }))
vi.mock("@/lib/service", () => ({
  getListResourceTypes: async () => ({ results: [{ id: "office" }], meta: { totalItems: 1 } }),
  getListResources: async () => ({ results: [{ id: "r1", resourceTypeId: "office", hidden: true, status: "available" }], meta: { totalItems: 1 } }),
}))
vi.mock("./room-type-list", () => ({ RoomTypeList: () => null }))

import RoomTypesPage from "./page"

it.each([true, false])("counts the rooms of each type, hidden ones too (admin: %s)", async (admin) => {
  isAdmin.mockResolvedValue(admin)
  const { props } = await RoomTypesPage()
  expect(props.canManage).toBe(admin)
  expect(props.rooms?.office.total).toBe(1)
})
