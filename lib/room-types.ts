import { allPages } from "@/lib/all-pages"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { cachedStats } from "@/lib/cached-stats"
import { getListResourceTypes } from "@/lib/service"
import type { ResourceTypeDto } from "@/lib/service/HsService"

export type RoomType = Pick<ResourceTypeDto, "id" | "slug" | "name" | "icon" | "canBook">

const load = cachedStats<[fields: string], RoomType[]>(STATS_CACHE_TAGS.resourceTypes, async (params) => {
  const types = await allPages<ResourceTypeDto>((page) => getListResourceTypes({ ...page, sort: "ASC" }, params))
  // By name: the API moves a type to the end when it is edited.
  return types.map(({ id, slug, name, icon, canBook }) => ({ id, slug, name, icon, canBook })).sort((a, b) => a.name.localeCompare(b.name))
})

/**
 * The room types for the menu and the calendar: cached, so it does not
 * ask the API each time. Null when they could not be loaded. The fields are part
 * of the key, so a release never reads what an older one kept without them.
 */
export const roomTypes = () => load("id slug name icon canBook")
