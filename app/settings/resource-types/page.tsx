import { statusTabs } from "@/app/space/resources/resource-status"
import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListResources, getListResourceTypes } from "@/lib/service"
import type { ResourceDto, ResourceTypeDto } from "@/lib/service/HsService"
import type { TypeRooms } from "./room-type-card"
import { RoomTypeList } from "./room-type-list"

/** "4 reserved, 6 free soon" for the rooms of each type. */
function byType(rooms: ResourceDto[]): Record<string, TypeRooms> {
  return Object.fromEntries(
    [...Map.groupBy(rooms, ({ resourceTypeId }) => resourceTypeId)].map(([id, own]) => [
      id,
      {
        total: own.length,
        note: statusTabs(own)
          .filter(({ count }) => count)
          .map(({ label, count }) => `${count} ${label.toLowerCase()}`)
          .join(", "),
      },
    ]),
  )
}

export default async function RoomTypesPage() {
  const canManage = await isAdmin()
  const [types, rooms] = await Promise.all([
    loadAll<ResourceTypeDto>("room types", getListResourceTypes),
    canManage ? loadAll<ResourceDto>("rooms", getListResources) : null,
  ])
  return <RoomTypeList types={types} rooms={rooms && byType(rooms)} canManage={canManage} />
}
