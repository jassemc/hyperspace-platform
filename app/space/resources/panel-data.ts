"use server"

import { loadOrNull } from "@/lib/auth/load-or-null"
import { allPages } from "@/lib/all-pages"
import { getListResources, getResource } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"
import type { RoomChoice } from "./room-form-place"

/** One room, with what a list leaves out: who had it last, and what is around and inside it. */
export async function openRoomAction(id: string): Promise<ResourceDto | null> {
  return loadOrNull("the room", getResource(id) as Promise<ResourceDto>)
}

/** Every room the form can put this one in, or inside it. Only what it shows: the full list is large. */
export async function roomChoicesAction(): Promise<RoomChoice[] | null> {
  const rooms = await loadOrNull("the rooms", allPages<ResourceDto>((page) => getListResources({ ...page, sort: "ASC" })))
  return (
    rooms?.map(({ id, name, parentId, locationId, resourceTypeId, resourceType, capacity, active, targetPlanIds }) => ({
      id,
      name,
      parentId: parentId ?? null,
      locationId,
      resourceTypeId,
      typeName: resourceType?.name ?? "Room",
      capacity,
      active,
      targetPlanIds,
    })) ?? null
  )
}
