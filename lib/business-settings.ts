import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { cachedStats } from "@/lib/cached-stats"
import { getBusinessSettings } from "@/lib/service"
import type { BusinessSettingsDto } from "@/lib/service/HsService"

/** Cached: every page needs the VAT rate for its forms, and it hardly ever changes. */
export const businessSettings = cachedStats(
  STATS_CACHE_TAGS.businessSettings,
  async (params): Promise<BusinessSettingsDto> => getBusinessSettings(params),
)
