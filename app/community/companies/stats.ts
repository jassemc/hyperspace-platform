import { getCompanyStats } from "@/lib/service"
import type { CompanyStatsDto } from "@/lib/service/HsService"
import { cachedStats } from "@/lib/cached-stats"

/** The counts on the list's tabs. Positional arguments, as for memberStats: an options object would never hit the cache. */
export const companyStats = cachedStats(
  "stats:companies",
  (
    params,
    q: string | undefined,
    createdFrom: string | undefined,
    createdTo: string | undefined
  ) => getCompanyStats({ q, createdFrom, createdTo }, params) as Promise<CompanyStatsDto>
)
