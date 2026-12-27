import { allPages } from "@/lib/all-pages"
import { businessToday } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { isAdmin } from "@/lib/auth/role"
import { roomTypes } from "@/lib/room-types"
import { firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListResources } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"
import { isResourceStatus, roomsOnPage, statusTabs } from "./resource-status"
import { ResourceTable } from "./resource-table"

export async function ResourceTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const resourceTypeId = firstParam(params.resourceTypeId) || undefined
  const statusParam = firstParam(params.status)
  const status = isResourceStatus(statusParam) ? statusParam : undefined

  // All of them, for the numbers on the tabs; the page is cut out of these.
  const [rooms, types, canManage, timeZone] = await Promise.all([
    loadOrNull("resources", allPages<ResourceDto>((page) => getListResources({ ...page, sort: "ASC", q, resourceTypeId }))),
    roomTypes(),
    isAdmin(),
    primaryTimeZone(),
  ])
  const { results, total } = roomsOnPage(rooms, { status, limit, offset })

  return (
    <ResourceTable
      clock={{ renderedAt: Date.now(), today: businessToday(timeZone) }}
      data={results}
      totalCount={total}
      resourceTypeNames={Object.fromEntries((types ?? []).map(({ id, name }) => [id, name]))}
      tabs={statusTabs(rooms)}
      allCount={rooms?.length}
      canManage={canManage}
    />
  )
}
