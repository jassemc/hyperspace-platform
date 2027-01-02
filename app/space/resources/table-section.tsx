import { businessToday } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { isAdmin } from "@/lib/auth/role"
import { roomTypes } from "@/lib/room-types"
import { firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { loadPage } from "@/lib/load-page"
import { getListResources, getResourceCounts } from "@/lib/service"
import type { ResourceCountsDto, ResourceDto } from "@/lib/service/HsService"
import { isResourceStatus, RESOURCE_STATUS_VALUES, statusTabs } from "./resource-status"
import { ResourceTable } from "./resource-table"

const NO_ROOMS = {
  page: { results: [], total: 0 },
  counts: { total: 0, counts: RESOURCE_STATUS_VALUES.map((key) => ({ key, count: 0 })) },
}
const NOT_LOADED = { page: { results: null, total: 0 }, counts: null }

export async function ResourceTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const slug = firstParam(params.type) || undefined
  const statusParam = firstParam(params.status)
  const status = isResourceStatus(statusParam) ? statusParam : undefined

  const types = await roomTypes()
  const resourceTypeId = types?.find((type) => type.slug === slug)?.id
  // A type that is not known must not show the rooms of all of them.
  const canLoad = !slug || resourceTypeId
  const none = types ? NO_ROOMS : NOT_LOADED
  const [{ results, total }, counts, canManage, timeZone] = await Promise.all([
    canLoad ? loadPage<ResourceDto>("resources", getListResources({ limit, offset, sort: "ASC", q, resourceTypeId, status })) : none.page,
    canLoad ? loadOrNull("resource counts", getResourceCounts({ q, resourceTypeId }) as Promise<ResourceCountsDto>) : none.counts,
    isAdmin(),
    primaryTimeZone(),
  ])

  return (
    <ResourceTable
      clock={{ renderedAt: Date.now(), today: businessToday(timeZone) }}
      data={results}
      totalCount={total}
      tabs={statusTabs(counts)}
      allCount={counts?.total}
      canManage={canManage}
    />
  )
}
