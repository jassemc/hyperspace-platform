import { loadPage } from "@/lib/load-page"
import { pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListAmenities } from "@/lib/service"
import type { AmenityDto } from "@/lib/service/HsService"
import { AmenityTable } from "./amenity-table"

export async function AmenityTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const { limit, offset, q } = pageQuery(await resolveSearchParams(searchParams))
  const { results, total } = await loadPage<AmenityDto>("amenities", getListAmenities({ limit, offset, sort: "ASC", q }))

  return <AmenityTable data={results} totalCount={total} />
}
