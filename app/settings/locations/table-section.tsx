import { loadPage } from "@/lib/load-page"
import { pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListLocations } from "@/lib/service"
import type { LocationDto } from "@/lib/service/HsService"
import { LocationTable } from "./location-table"

export async function LocationTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const { limit, offset, q } = pageQuery(await resolveSearchParams(searchParams))
  const { results, total } = await loadPage<LocationDto>("locations", getListLocations({ limit, offset, sort: "ASC", q }))

  return <LocationTable data={results} totalCount={total} />
}
