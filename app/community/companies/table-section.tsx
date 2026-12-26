import { loadPage } from "@/lib/load-page"
import { pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListCompanies } from "@/lib/service"
import type { CompanyDto } from "@/lib/service/HsService"
import { CompanyTable } from "./company-table"

export async function CompanyTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const { limit, offset, q } = pageQuery(await resolveSearchParams(searchParams))
  const { results, total } = await loadPage<CompanyDto>("companies", getListCompanies({ limit, offset, sort: "ASC", q }))

  return <CompanyTable data={results} totalCount={total} />
}
