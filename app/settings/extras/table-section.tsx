import { loadPage } from "@/lib/load-page"
import { pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListExtras } from "@/lib/service"
import type { ExtraDto } from "@/lib/service/HsService"
import { ExtraTable } from "./extra-table"

export async function ExtraTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const { limit, offset, q } = pageQuery(await resolveSearchParams(searchParams))
  const { results, total } = await loadPage<ExtraDto>("extras", getListExtras({ limit, offset, sort: "ASC", q }))

  return <ExtraTable data={results} totalCount={total} />
}
