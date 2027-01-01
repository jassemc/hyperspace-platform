import { allPages } from "@/lib/all-pages"
import { getListResources } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"
import type { RoomChoice } from "./room-form-place"

/** Every room the form can put this one in, or inside it. Only what it shows: the full list is large. */
export async function roomChoices(): Promise<RoomChoice[]> {
  const rooms = await allPages<ResourceDto>((page) => getListResources({ ...page, sort: "ASC" }))
  return rooms.map(({ id, name, parentId, locationId, resourceTypeId, resourceType, capacity, active, targetPlanIds }) => ({
    id,
    name,
    parentId: parentId ?? null,
    locationId,
    resourceTypeId,
    typeName: resourceType?.name ?? "Room",
    capacity,
    active,
    targetPlanIds,
  }))
}
