import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListResources, getListResourceTypes } from "@/lib/service"
import type { ResourceDto, ResourceTypeDto } from "@/lib/service/HsService"
import { RoomTypeList } from "./room-type-list"

export default async function RoomTypesPage() {
  const canManage = await isAdmin()
  const [types, rooms] = await Promise.all([
    loadAll<ResourceTypeDto>("room types", getListResourceTypes),
    canManage ? loadAll<ResourceDto>("rooms", getListResources) : null,
  ])
  const counts: Record<string, number> = {}
  for (const { resourceTypeId } of rooms ?? []) counts[resourceTypeId] = (counts[resourceTypeId] ?? 0) + 1
  return <RoomTypeList types={types} roomCounts={rooms && counts} canManage={canManage} />
}
