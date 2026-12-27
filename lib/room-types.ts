import { allPages } from "@/lib/all-pages"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { cachedStats } from "@/lib/cached-stats"
import { getListResourceTypes } from "@/lib/service"
import type { ResourceTypeDto } from "@/lib/service/HsService"

/**
 * The room types for the menu, which is on every page: cached, so it does not
 * ask the API each time. Null when they could not be loaded.
 */
export const roomTypes = cachedStats(STATS_CACHE_TAGS.resourceTypes, async (params) => {
  const types = await allPages<ResourceTypeDto>((page) => getListResourceTypes({ ...page, sort: "ASC" }, params))
  // By name: the API moves a type to the end when it is edited.
  return types.map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
})
