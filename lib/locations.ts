import { cache } from "react"
import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { cachedStats } from "@/lib/cached-stats"
import { getListLocations } from "@/lib/service"
import type { LocationDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"

/** All locations, closed ones too. Cached: they hardly ever change. Null when they could not be loaded. */
export const allLocations = cachedStats(
  STATS_CACHE_TAGS.locations,
  (params): Promise<LocationDto[]> => allPages<LocationDto>((page) => getListLocations({ ...page, sort: "ASC" }, params)),
  "stats:locations all",
)

/**
 * The site staff work at. One is the common case; with several the first wins.
 * Cached: every page with a clock needs it, and it hardly ever changes.
 */
export const primaryLocation = cachedStats(STATS_CACHE_TAGS.locations, async (params): Promise<LocationDto | null> => {
  const page = await getListLocations({ limit: 1, offset: 0, sort: "ASC" }, params)
  return ((page?.results ?? []) as LocationDto[])[0] ?? null
})

/**
 * Whether there is no location at all. Ask it when a figure of the space did not load:
 * the API refuses those without a location. `primaryLocation` cannot tell, as it is also null in an outage.
 */
export const noLocationYet = cache(async (): Promise<boolean> => {
  const page = await loadOrNull("locations", getListLocations({ limit: 1, offset: 0, sort: "ASC" }))
  return page?.results?.length === 0
})

/**
 * The zone the page's clock is drawn in. The calendar's own envelope
 * timezone overrides it for the grid.
 */
export async function primaryTimeZone(): Promise<string> {
  return (await primaryLocation())?.timezone ?? DEFAULT_TIMEZONE
}

/** Their names by id, for rows that carry only the id. Empty when they could not be loaded. */
export async function locationNames(): Promise<Record<string, string>> {
  return Object.fromEntries(((await allLocations()) ?? []).map(({ id, name }) => [id, name]))
}
