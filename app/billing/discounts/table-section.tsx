import { loadNames, loadPage } from "@/lib/load-page"
import { asEnum, firstParam, pageQuery, resolveSearchParams, type SearchParamsInput } from "@/lib/search-params"
import { getListDiscounts, getListPlans, getListResourceRates } from "@/lib/service"
import type { DiscountDto, DiscountKind, DiscountStatus } from "@/lib/service/HsService"
import { DISCOUNT_KIND_LABELS } from "./discount-meta"
import { DiscountTable } from "./discount-table"

const KINDS = Object.keys(DISCOUNT_KIND_LABELS) as DiscountKind[]
const STATUSES: DiscountStatus[] = ["active", "archived"]

export async function DiscountTableSection({
  searchParams,
}: Readonly<{ searchParams?: SearchParamsInput }>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const kind = asEnum(firstParam(params.kind), KINDS)
  const status = asEnum(firstParam(params.status), STATUSES)

  const [{ results, total }, planNames, rateNames] = await Promise.all([
    loadPage<DiscountDto>("discounts", getListDiscounts({ limit, offset, sort: "ASC", q, kind, status })),
    // Discounts carry only the ids of what they apply to.
    loadNames("plans", getListPlans({ limit: 100, offset: 0, sort: "ASC" })),
    loadNames("rates", getListResourceRates({ limit: 100, offset: 0, sort: "ASC" })),
  ])

  return (
    <DiscountTable
      data={results}
      totalCount={total}
      planNames={planNames}
      rateNames={rateNames}
      activeKind={kind}
      activeStatus={status}
    />
  )
}
