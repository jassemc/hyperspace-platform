import { isAdmin } from "@/lib/auth/role"
import { loadNames, loadPage } from "@/lib/load-page"
import { firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListResources, getListResourceTypes } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"
import { isResourceStatus } from "./resource-status"
import { ResourceTable } from "./resource-table"

export async function ResourceTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const resourceTypeId = firstParam(params.resourceTypeId) || undefined
  const statusParam = firstParam(params.status)
  const status = isResourceStatus(statusParam) ? statusParam : undefined

  const [{ results, total }, resourceTypeNames, canManage] = await Promise.all([
    loadPage<ResourceDto>("resources", getListResources({ limit, offset, sort: "ASC", q, resourceTypeId, status })),
    // Resources carry only a type id; the API's largest page is 100.
    loadNames("resource types", getListResourceTypes({ limit: 100, offset: 0, sort: "ASC" })),
    isAdmin(),
  ])

  return (
    <ResourceTable
      data={results}
      totalCount={total}
      resourceTypeNames={resourceTypeNames}
      activeResourceTypeId={resourceTypeId}
      activeStatus={status}
      canManage={canManage}
    />
  )
}
