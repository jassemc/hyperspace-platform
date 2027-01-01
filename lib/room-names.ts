import { allPages } from "@/lib/all-pages"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { cachedStats } from "@/lib/cached-stats"
import { getListResources } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"

export type RoomName = Pick<ResourceDto, "id" | "name">

/** The rooms booked by time, to filter bookings by. Cached: the list is drawn with every click on Bookings. */
export const roomNames = cachedStats<[], RoomName[]>(STATS_CACHE_TAGS.rooms, async (params) => {
  const rooms = await allPages<ResourceDto>((page) => getListResources({ ...page, sort: "ASC", canBook: true }, params))
  return rooms.map(({ id, name }) => ({ id, name }))
})
