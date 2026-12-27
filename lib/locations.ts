import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { cachedStats } from "@/lib/cached-stats"
import { getListLocations } from "@/lib/service"
import type { LocationDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"

/**
 * The site staff work at. One is the common case; with several the first wins.
 * Cached: every page with a clock needs it, and it hardly ever changes.
 */
export const primaryLocation = cachedStats(STATS_CACHE_TAGS.locations, async (params): Promise<LocationDto | null> => {
  const page = await getListLocations({ limit: 1, offset: 0, sort: "ASC" }, params)
  return ((page?.results ?? []) as LocationDto[])[0] ?? null
})

/**
 * The zone the page's clock is drawn in. The calendar's own envelope
 * timezone overrides it for the grid.
 */
export async function primaryTimeZone(): Promise<string> {
  return (await primaryLocation())?.timezone ?? DEFAULT_TIMEZONE
}
