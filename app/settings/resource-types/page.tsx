import { statusTabs } from "@/app/space/resources/resource-status"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListResourceTypes, getResourceCounts } from "@/lib/service"
import type { ResourceCountsDto, ResourceTypeDto } from "@/lib/service/HsService"
import type { TypeRooms } from "./room-type-card"
import { RoomTypeList } from "./room-type-list"

/** "4 reserved, 6 free soon" for the rooms of each type. */
function byType(counts: ResourceCountsDto): Record<string, TypeRooms> {
  return Object.fromEntries(
    counts.byType.map((own) => [
      own.resourceTypeId,
      {
        total: own.total,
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
  const [types, counts] = await Promise.all([
    loadAll<ResourceTypeDto>("room types", getListResourceTypes),
    loadOrNull("room counts", getResourceCounts({}) as Promise<ResourceCountsDto>),
  ])
  return <RoomTypeList types={types} rooms={counts && byType(counts)} canManage={canManage} />
}
