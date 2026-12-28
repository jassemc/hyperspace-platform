import { loadPage } from "@/lib/load-page"
import {
  asEnum,
  firstParam,
  pageQuery,
  resolveSearchParams,
  type SearchParamsInput,
} from "@/lib/search-params"
import { getListCompanies } from "@/lib/service"
import type { CompanyDto, CompanyStatus } from "@/lib/service/HsService"
import { COMPANY_STATUS_VALUES } from "./company-status"
import { CompanyTable } from "./company-table"
import { companyStats } from "./stats"

export async function CompanyTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const status = asEnum<CompanyStatus>(firstParam(params.status), COMPANY_STATUS_VALUES)
  // ISO instants, not day strings: the client converts the picked day in the
  // reader's own zone, since a company has no location of its own.
  const createdFrom = firstParam(params.createdFrom) || undefined
  const createdTo = firstParam(params.createdTo) || undefined

  const [{ results, total }, stats] = await Promise.all([
    loadPage<CompanyDto>(
      "companies",
      getListCompanies({ limit, offset, sort: "DESC", q, status, createdFrom, createdTo }),
    ),
    // Narrowed like the rows, so the tab counts always describe them.
    companyStats(q, createdFrom, createdTo),
  ])

  return (
    <CompanyTable
      data={results}
      totalCount={total}
      stats={stats}
      activeStatus={status}
      activeCreatedFrom={createdFrom}
      activeCreatedTo={createdTo}
    />
  )
}
