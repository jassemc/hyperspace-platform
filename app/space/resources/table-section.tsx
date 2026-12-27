import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { isAdmin } from "@/lib/auth/role"
import { loadPage } from "@/lib/load-page"
import { roomTypes } from "@/lib/room-types"
import { firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListResources } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"
import { loadCardFacts } from "./load-card-facts"
import { isResourceStatus, statusTabs } from "./resource-status"
import { ResourceTable } from "./resource-table"

export async function ResourceTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const resourceTypeId = firstParam(params.resourceTypeId) || undefined
  const statusParam = firstParam(params.status)
  const status = isResourceStatus(statusParam) ? statusParam : undefined

  const [{ results, total }, rooms, types, canManage] = await Promise.all([
    loadPage<ResourceDto>("resources", getListResources({ limit, offset, sort: "ASC", q, resourceTypeId, status })),
    // For the numbers on the tabs: every status, however many pages.
    loadOrNull(
      "the rooms in each status",
      allPages<ResourceDto>((page) => getListResources({ ...page, sort: "ASC", q, resourceTypeId })),
    ),
    roomTypes(),
    isAdmin(),
  ])

  return (
    <ResourceTable
      // Not awaited: the list is there before what is on today.
      facts={loadCardFacts(results ?? [])}
      data={results}
      totalCount={total}
      resourceTypeNames={Object.fromEntries((types ?? []).map(({ id, name }) => [id, name]))}
      tabs={statusTabs(rooms)}
      allCount={rooms?.length}
      canManage={canManage}
    />
  )
}
