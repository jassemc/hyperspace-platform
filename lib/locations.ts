import { cache } from "react"
import { getListLocations } from "@/lib/service"
import type { LocationDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"

/** The site staff work at. One is the common case; with several the first wins. */
export const primaryLocation = cache(async (): Promise<LocationDto | null> => {
  try {
    const page = await getListLocations({ limit: 1, offset: 0, sort: "ASC" })
    return ((page?.results ?? []) as LocationDto[])[0] ?? null
  } catch {
    return null
  }
})

/**
 * The zone the page's clock is drawn in. The calendar's own envelope
 * timezone overrides it for the grid.
 */
export async function primaryTimeZone(): Promise<string> {
  return (await primaryLocation())?.timezone ?? DEFAULT_TIMEZONE
}
