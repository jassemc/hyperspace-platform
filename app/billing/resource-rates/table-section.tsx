import { loadNames, loadPage } from "@/lib/load-page"
import { firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListResourceRates, getListResourceTypes } from "@/lib/service"
import type { ResourceRateDto } from "@/lib/service/HsService"
import { ResourceRateTable } from "./resource-rate-table"

export async function ResourceRateTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const resourceTypeId = firstParam(params.resourceTypeId) || undefined

  const [{ results, total }, resourceTypeNames] = await Promise.all([
    loadPage<ResourceRateDto>("rates", getListResourceRates({ limit, offset, sort: "ASC", q, resourceTypeId })),
    // Rates carry only a type id.
    loadNames("resource types", getListResourceTypes({ limit: 100, offset: 0, sort: "ASC" })),
  ])

  return (
    <ResourceRateTable
      data={results}
      totalCount={total}
      resourceTypeNames={resourceTypeNames}
      activeResourceTypeId={resourceTypeId}
    />
  )
}
