import { loadPage } from "@/lib/load-page"
import { pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListPlanCategories } from "@/lib/service"
import type { PlanCategoryDto } from "@/lib/service/HsService"
import { PlanCategoryTable } from "./plan-category-table"

export async function PlanCategoryTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const { limit, offset, q } = pageQuery(await resolveSearchParams(searchParams))
  // The API returns them in display order.
  const { results, total } = await loadPage<PlanCategoryDto>("plan categories", getListPlanCategories({ limit, offset, sort: "ASC", q }))

  return <PlanCategoryTable data={results} totalCount={total} />
}
