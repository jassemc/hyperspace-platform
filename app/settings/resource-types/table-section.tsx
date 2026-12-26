import { loadPage } from "@/lib/load-page"
import { pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListResourceTypes } from "@/lib/service"
import type { ResourceTypeDto } from "@/lib/service/HsService"
import { ResourceTypeTable } from "./resource-type-table"

export async function ResourceTypeTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const { limit, offset, q } = pageQuery(await resolveSearchParams(searchParams))
  const { results, total } = await loadPage<ResourceTypeDto>("resource types", getListResourceTypes({ limit, offset, sort: "ASC", q }))

  return <ResourceTypeTable data={results} totalCount={total} />
}
